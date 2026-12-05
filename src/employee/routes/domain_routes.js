import express from "express";
import { authenticationHandler, employeeOrManager } from "../../middleware/verify_token.js";
import { getExpiringAssignedDomains } from "../controllers/domain_controller.js";

const router = express.Router();

router.post(
  "/employee/domains/expiring",
  authenticationHandler,
  employeeOrManager,
  getExpiringAssignedDomains,
);

export default router;
