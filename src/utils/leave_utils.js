import { LeaveModel } from "../admin/models/leave_model.js";
import { EmployeeModel } from "../admin/models/employee_model.js";
import { Op } from "sequelize";

/**
 * Calculates leave balance dynamically based on monthly accrual and usage.
 * Business Rules:
 * - 24 leaves per year (12 CL, 12 SL)
 * - 1 CL & 1 SL credited per month
 * - Reset every January
 */
export const calculateLeaveSummary = async (employeeid) => {
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth() + 1; // 1-indexed

    const employee = await EmployeeModel.findOne({ where: { employeeid } });
    if (!employee) {
        throw new Error("Employee not found");
    }

    const parseDateString = (dateString) => {
        if (!dateString) return new Date(NaN);
        if (typeof dateString === 'string') {
            const parts = dateString.split(/[-/]/);
            if (parts.length === 3) {
                // If format is DD-MM-YYYY or DD/MM/YYYY
                if (parts[0].length === 2 && parts[2].length === 4) {
                    return new Date(`${parts[2]}-${parts[1]}-${parts[0]}`);
                }
            }
        }
        return new Date(dateString);
    };

    let creationDate = parseDateString(employee.joiningdate);
    if (isNaN(creationDate.getTime())) {
        creationDate = new Date(employee.createdAt);
        if (isNaN(creationDate.getTime())) {
            creationDate = now;
        }
    }

    const joinYear = creationDate.getFullYear();
    const joinMonth = creationDate.getMonth() + 1; // 1-indexed

    // Calculate active months in the year (for yearlyTotal)
    let activeMonthsInYear = 12;
    if (joinYear === currentYear) {
        activeMonthsInYear = 12 - joinMonth + 1;
    } else if (joinYear > currentYear) {
        activeMonthsInYear = 0;
    }

    // Calculate eligible months up to the current month (for eligibleLeaves)
    let eligibleMonths = 0;
    if (joinYear === currentYear) {
        if (currentMonth >= joinMonth) {
            eligibleMonths = currentMonth - joinMonth + 1;
        }
    } else if (joinYear < currentYear) {
        // Accumulate from January up to the current month
        eligibleMonths = currentMonth;
    }

    const monthlyEntitlementCL = 1;
    const monthlyEntitlementSL = 1;

    // Yearly totals (rest of the year)
    const yearlyTotalCL = activeMonthsInYear * monthlyEntitlementCL;
    const yearlyTotalSL = activeMonthsInYear * monthlyEntitlementSL;
    const yearlyTotalLeaves = yearlyTotalCL + yearlyTotalSL;

    // Eligible totals (up to current month)
    const eligibleCL = eligibleMonths * monthlyEntitlementCL;
    const eligibleSL = eligibleMonths * monthlyEntitlementSL;
    const totalEligibleLeaves = eligibleCL + eligibleSL;

    // Fetch all approved and pending leaves for this employee in the current year
    const takenLeaves = await LeaveModel.findAll({
        where: {
            employeeid,
            status: { [Op.in]: ["Approved", "Pending"] },
            startdate: {
                [Op.gte]: `${currentYear}-01-01`,
                [Op.lte]: `${currentYear}-12-31`,
            },
        },
    });

    let takenCL = 0;
    let takenSL = 0;
    let takenLOP = 0;

    takenLeaves.forEach((leave) => {
        const days = parseFloat(leave.totaldays || 0);
        if (leave.leavetype === "Casual Leave") {
            takenCL += days;
        } else if (leave.leavetype === "Sick Leave") {
            takenSL += days;
        } else if (leave.leavetype === "Loss of Pay") {
            takenLOP += days;
        }
    });

    const takenTotal = takenCL + takenSL;

    return {
        employeeId: employeeid,
        month: now.toLocaleString("default", { month: "long" }),
        eligibleLeaves: totalEligibleLeaves,
        takenLeaves: takenTotal,
        balanceLeaves: Math.max(0, totalEligibleLeaves - takenTotal),
        yearlyTotal: yearlyTotalLeaves,
        casualLeave: {
            eligible: eligibleCL,
            taken: takenCL,
            balance: Math.max(0, eligibleCL - takenCL),
            yearlyTotal: yearlyTotalCL,
        },
        sickLeave: {
            eligible: eligibleSL,
            taken: takenSL,
            balance: Math.max(0, eligibleSL - takenSL),
            yearlyTotal: yearlyTotalSL,
        },
        lossOfPay: {
            taken: takenLOP
        },
        monthlyEntitlement: {
            casualLeave: monthlyEntitlementCL,
            sickLeave: monthlyEntitlementSL,
            total: monthlyEntitlementCL + monthlyEntitlementSL
        },
        activeMonthsInYear,
        eligibleMonths
    };
};
