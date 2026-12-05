import express from "express";
import {
  authenticationHandler,
  adminOrManagerOnly,
} from "../../middleware/verify_token.js";
import {
  addDomain,
  updateDomain,
  listDomain,
  deleteDomain,
  addAssignDomain,
  updateAssignDomain,
  getAllAssignDomains,
  deleteAssignDomain,
  updateAssignDomainStatus,
} from "../controllers/domain_controller.js";

const router = express.Router();

router.post(
  "/domains/add",
  authenticationHandler,
  adminOrManagerOnly,
  addDomain,
);

router.post(
  "/domains/update",
  authenticationHandler,
  adminOrManagerOnly,
  updateDomain,
);

router.post(
  "/domains/list",
  authenticationHandler,
  adminOrManagerOnly,
  listDomain,
);

router.post(
  "/domains/delete",
  authenticationHandler,
  adminOrManagerOnly,
  deleteDomain,
);

router.post(
  "/domains/assign/add",
  authenticationHandler,
  adminOrManagerOnly,
  addAssignDomain,
);

router.post(
  "/domains/assign/update",
  authenticationHandler,
  adminOrManagerOnly,
  updateAssignDomain,
);

router.post(
  "/domains/assign/list",
  authenticationHandler,
  adminOrManagerOnly,
  getAllAssignDomains,
);

router.post(
  "/domains/assign/delete",
  authenticationHandler,
  adminOrManagerOnly,
  deleteAssignDomain,
);

router.post(
  "/domains/assign/update-status",
  authenticationHandler,
  updateAssignDomainStatus,
);

export default router;
