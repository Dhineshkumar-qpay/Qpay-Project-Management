import { Op } from "sequelize";
import {
  DomainModel,
  AssignDomainsModel,
} from "../models/domain_model.js";
import { EmployeeModel } from "../models/employee_model.js";
import {
  ApiErrorResponse,
  ApiSuccessResponse,
  SuccessResponse,
} from "../../utils/response.js";

const validateDomainFields = (domainname, domainurl, expiredate) => {
  if (!domainname || !domainname.toString().trim()) {
    throw new ApiErrorResponse("domainname is required", 400);
  }
  if (!domainurl || !domainurl.toString().trim()) {
    throw new ApiErrorResponse("domainurl is required", 400);
  }
  if (!expiredate) {
    throw new ApiErrorResponse("expiredate is required", 400);
  }

  const parsedExpireDate = new Date(expiredate);
  if (Number.isNaN(parsedExpireDate.getTime())) {
    throw new ApiErrorResponse("expiredate must be a valid date", 400);
  }
  return {
    domainname: domainname.toString().trim(),
    domainurl: domainurl.toString().trim(),
    expiredate: parsedExpireDate,
  };
};

export const addDomain = async (req, res, next) => {
  try {
    const values = validateDomainFields(
      req.body.domainname,
      req.body.domainurl,
      req.body.expiredate,
    );

    const alreadyExists = await DomainModel.findOne({
      where: {
        [Op.or]: [
          { domainname: values.domainname },
          { domainurl: values.domainurl },
        ],
      },
    });

    if (alreadyExists) {
      throw new ApiErrorResponse(
        "Domain with the same name or URL already exists",
        400,
      );
    }

    const domain = await DomainModel.create(values);

    return SuccessResponse(
      res,
      new ApiSuccessResponse({
        statusCode: 201,
        message: "Domain added successfully",
        data: domain.domainid,
      }),
    );
  } catch (error) {
    next(error);
  }
};

export const updateDomain = async (req, res, next) => {
  try {
    const { domainid } = req.body;
    if (!domainid) {
      throw new ApiErrorResponse("domainid is required", 400);
    }

    const existingDomain = await DomainModel.findByPk(domainid);
    if (!existingDomain) {
      throw new ApiErrorResponse("Domain not found", 404);
    }

    const domainname =
      req.body.domainname !== undefined
        ? req.body.domainname
        : existingDomain.domainname;
    const domainurl =
      req.body.domainurl !== undefined
        ? req.body.domainurl
        : existingDomain.domainurl;
    const expiredate =
      req.body.expiredate !== undefined
        ? req.body.expiredate
        : existingDomain.expiredate;
    const values = validateDomainFields(domainname, domainurl, expiredate);

    const duplicate = await DomainModel.findOne({
      where: {
        domainid: { [Op.ne]: existingDomain.domainid },
        [Op.or]: [
          { domainname: values.domainname },
          { domainurl: values.domainurl },
        ],
      },
    });

    if (duplicate) {
      throw new ApiErrorResponse(
        "Domain with the same name or URL already exists",
        400,
      );
    }

    await DomainModel.sequelize.transaction(async (transaction) => {
      await existingDomain.update(values, { transaction });
      await AssignDomainsModel.update(
        { isupdated: false },
        {
          where: { domainid: existingDomain.domainid },
          transaction,
        },
      );
    });

    return SuccessResponse(
      res,
      new ApiSuccessResponse({
        statusCode: 200,
        message: "Domain updated successfully",
        data: existingDomain.domainid,
      }),
    );
  } catch (error) {
    next(error);
  }
};

export const listDomain = async (req, res, next) => {
  try {
    const domains = await DomainModel.findAll({
      order: [["domainid", "ASC"]],
    });

    return SuccessResponse(
      res,
      new ApiSuccessResponse({
        statusCode: 200,
        message: "Domains fetched successfully",
        data: domains,
      }),
    );
  } catch (error) {
    next(error);
  }
};

export const deleteDomain = async (req, res, next) => {
  try {
    const { domainid } = req.body;
    if (!domainid) {
      throw new ApiErrorResponse("domainid is required", 400);
    }

    const domain = await DomainModel.findByPk(domainid);
    if (!domain) {
      throw new ApiErrorResponse("Domain not found", 404);
    }

    await domain.destroy();

    return SuccessResponse(
      res,
      new ApiSuccessResponse({
        statusCode: 200,
        message: "Domain deleted successfully",
      }),
    );
  } catch (error) {
    next(error);
  }
};

export const addAssignDomain = async (req, res, next) => {
  try {
    const { domainid, employeeid } = req.body;

    if (!domainid) {
      throw new ApiErrorResponse("domainid is required", 400);
    }
    if (!employeeid) {
      throw new ApiErrorResponse("employeeid is required", 400);
    }

    const domain = await DomainModel.findByPk(domainid);
    if (!domain) {
      throw new ApiErrorResponse("Domain not found", 404);
    }

    const employee = await EmployeeModel.findByPk(employeeid);
    if (!employee) {
      throw new ApiErrorResponse("Employee not found", 404);
    }

    const existingAssignment = await AssignDomainsModel.findOne({
      where: { domainid, employeeid },
    });
    if (existingAssignment) {
      throw new ApiErrorResponse(
        "This domain is already assigned to the selected employee",
        400,
      );
    }

    const assignment = await AssignDomainsModel.create({
      domainid,
      employeeid,
    });

    return SuccessResponse(
      res,
      new ApiSuccessResponse({
        statusCode: 201,
        message: "Domain assigned successfully",
        data: assignment.assigndomainid,
      }),
    );
  } catch (error) {
    next(error);
  }
};

export const updateAssignDomain = async (req, res, next) => {
  try {
    const { assigndomainid } = req.body;
    if (!assigndomainid) {
      throw new ApiErrorResponse("assigndomainid is required", 400);
    }
    if (
      req.body.domainid === undefined &&
      req.body.employeeid === undefined
    ) {
      throw new ApiErrorResponse(
        "domainid or employeeid is required to update the assignment",
        400,
      );
    }

    const assignment = await AssignDomainsModel.findByPk(assigndomainid);
    if (!assignment) {
      throw new ApiErrorResponse("Domain assignment not found", 404);
    }

    const domainid =
      req.body.domainid !== undefined ? req.body.domainid : assignment.domainid;
    const employeeid =
      req.body.employeeid !== undefined
        ? req.body.employeeid
        : assignment.employeeid;

    if (!domainid) {
      throw new ApiErrorResponse("domainid is required", 400);
    }
    if (!employeeid) {
      throw new ApiErrorResponse("employeeid is required", 400);
    }

    const domain = await DomainModel.findByPk(domainid);
    if (!domain) {
      throw new ApiErrorResponse("Domain not found", 404);
    }

    const employee = await EmployeeModel.findByPk(employeeid);
    if (!employee) {
      throw new ApiErrorResponse("Employee not found", 404);
    }

    const duplicate = await AssignDomainsModel.findOne({
      where: {
        assigndomainid: { [Op.ne]: assigndomainid },
        domainid,
        employeeid,
      },
    });
    if (duplicate) {
      throw new ApiErrorResponse(
        "This domain is already assigned to the selected employee",
        400,
      );
    }

    await assignment.update({ domainid, employeeid });

    return SuccessResponse(
      res,
      new ApiSuccessResponse({
        statusCode: 200,
        message: "Domain assignment updated successfully",
        data: assignment.assigndomainid,
      }),
    );
  } catch (error) {
    next(error);
  }
};

export const getAllAssignDomains = async (req, res, next) => {
  try {
    const assignments = await AssignDomainsModel.findAll({
      include: [
        {
          model: DomainModel,
          attributes: ["domainid", "domainname", "domainurl", "expiredate"],
        },
        {
          model: EmployeeModel,
          attributes: ["employeeid", "employeename", "email"],
        },
      ],
      order: [["assigndomainid", "ASC"]],
    });

    const data = assignments.map((assignment) => ({
      assigndomainid: assignment.assigndomainid,
      domainid: assignment.domainid,
      domainname: assignment.DomainModel?.domainname || null,
      domainurl: assignment.DomainModel?.domainurl || null,
      expiredate: assignment.DomainModel?.expiredate || null,
      employeeid: assignment.employeeid,
      employeename: assignment.EmployeeModel?.employeename || null,
      email: assignment.EmployeeModel?.email || null,
      isupdated: assignment.isupdated,
      lastupdatedat: assignment.lastupdatedat,
      createdAt: assignment.createdAt,
      updatedAt: assignment.updatedAt,
    }));

    return SuccessResponse(
      res,
      new ApiSuccessResponse({
        statusCode: 200,
        message: "Domain assignments fetched successfully",
        data,
      }),
    );
  } catch (error) {
    next(error);
  }
};

export const updateAssignDomainStatus = async (req, res, next) => {
  try {
    const { assigndomainid, isupdated, nextexpiredate } = req.body;

    if (!assigndomainid) {
      throw new ApiErrorResponse("assigndomainid is required", 400);
    }
    if (typeof isupdated !== "boolean") {
      throw new ApiErrorResponse("isupdated must be a boolean", 400);
    }
    let parsedNextExpireDate;
    if (nextexpiredate !== undefined && nextexpiredate !== null) {
      parsedNextExpireDate = new Date(nextexpiredate);
      if (Number.isNaN(parsedNextExpireDate.getTime())) {
        throw new ApiErrorResponse(
          "nextexpiredate must be a valid date",
          400,
        );
      }
    }
    if (!req.user?.employeeid) {
      throw new ApiErrorResponse(
        "Only the assigned employee can update this assignment status",
        403,
      );
    }

    const assignment = await AssignDomainsModel.findOne({
      where: {
        assigndomainid,
        employeeid: req.user.employeeid,
      },
    });
    if (!assignment) {
      throw new ApiErrorResponse("Domain assignment not found", 404);
    }

    const updatedDomain = await DomainModel.sequelize.transaction(
      async (transaction) => {
        let domain = null;
        if (parsedNextExpireDate) {
          domain = await DomainModel.findByPk(assignment.domainid, {
            transaction,
          });
          if (!domain) {
            throw new ApiErrorResponse("Domain not found", 404);
          }
          await domain.update(
            { expiredate: parsedNextExpireDate },
            { transaction },
          );
        }

        await assignment.update(
          {
            isupdated,
            lastupdatedat: new Date(),
          },
          { transaction },
        );

        return domain;
      },
    );

    return SuccessResponse(
      res,
      new ApiSuccessResponse({
        statusCode: 200,
        message: "Domain assignment status updated successfully",
        data: {
          assigndomainid: assignment.assigndomainid,
          isupdated: assignment.isupdated,
          lastupdatedat: assignment.lastupdatedat,
          ...(updatedDomain && { expiredate: updatedDomain.expiredate }),
        },
      }),
    );
  } catch (error) {
    next(error);
  }
};

export const deleteAssignDomain = async (req, res, next) => {
  try {
    const { assigndomainid } = req.body;
    if (!assigndomainid) {
      throw new ApiErrorResponse("assigndomainid is required", 400);
    }

    const assignment = await AssignDomainsModel.findByPk(assigndomainid);
    if (!assignment) {
      throw new ApiErrorResponse("Domain assignment not found", 404);
    }

    await assignment.destroy();

    return SuccessResponse(
      res,
      new ApiSuccessResponse({
        statusCode: 200,
        message: "Domain assignment deleted successfully",
      }),
    );
  } catch (error) {
    next(error);
  }
};
