import { Op } from "sequelize";
import {
  AssignDomainsModel,
  DomainModel,
} from "../../admin/models/domain_model.js";
import {
  ApiErrorResponse,
  ApiSuccessResponse,
  SuccessResponse,
} from "../../utils/response.js";

const getDateInIndia = (date) => {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const dateParts = Object.fromEntries(
    parts
      .filter((part) => part.type !== "literal")
      .map(({ type, value }) => [type, value]),
  );

  return {
    year: Number(dateParts.year),
    month: Number(dateParts.month),
    day: Number(dateParts.day),
  };
};

const formatDate = ({ year, month, day }) =>
  `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;

export const getExpiringAssignedDomains = async (req, res, next) => {
  try {
    const employeeid = req.user?.employeeid;
    if (!employeeid) {
      throw new ApiErrorResponse("Employee ID is missing from token", 403);
    }

    const today = getDateInIndia(new Date());
    const lastIncludedDay = new Date(
      Date.UTC(today.year, today.month - 1, today.day + 30),
    );
    const dayAfterWindow = new Date(
      Date.UTC(
        lastIncludedDay.getUTCFullYear(),
        lastIncludedDay.getUTCMonth(),
        lastIncludedDay.getUTCDate() + 1,
      ),
    );

    const assignments = await AssignDomainsModel.findAll({
      where: {
        employeeid,
        isupdated: false,
      },
      include: [
        {
          model: DomainModel,
          attributes: ["domainid", "domainname", "domainurl", "expiredate"],
          where: {
            expiredate: {
              [Op.gte]: formatDate(today),
              [Op.lt]: formatDate({
                year: dayAfterWindow.getUTCFullYear(),
                month: dayAfterWindow.getUTCMonth() + 1,
                day: dayAfterWindow.getUTCDate(),
              }),
            },
          },
          required: true,
        },
      ],
      order: [[DomainModel, "expiredate", "ASC"]],
    });

    const data = assignments.map((assignment) => ({
      assigndomainid: assignment.assigndomainid,
      domainid: assignment.DomainModel.domainid,
      domainname: assignment.DomainModel.domainname,
      domainurl: assignment.DomainModel.domainurl,
      expiredate: assignment.DomainModel.expiredate,
    }));

    return SuccessResponse(
      res,
      new ApiSuccessResponse({
        statusCode: 200,
        message: "Expiring assigned domains fetched successfully",
        data,
      }),
    );
  } catch (error) {
    next(error);
  }
};
