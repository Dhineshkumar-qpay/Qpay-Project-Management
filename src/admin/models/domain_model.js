import { DataTypes, Model } from "sequelize";
import { sequelize } from "../../../connection.js";

class DomainModel extends Model {}

DomainModel.init(
  {
    domainid: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    domainname: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    domainurl: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    expiredate: {
      type: DataTypes.DATE,
      allowNull: false,
    },
  },
  {
    sequelize: sequelize,
    tableName: "domain",
    modelName: "DomainModel",
    timestamps: true,
  },
);

class AssignDomainsModel extends Model {}

AssignDomainsModel.init(
  {
    assigndomainid: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    domainid: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    employeeid: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    isupdated: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
    },
    lastupdatedat: {
      type: DataTypes.DATE,
      allowNull: true,
    },
  },
  {
    sequelize: sequelize,
    tableName: "assigndomain",
    modelName: "AssignDomainsModel",
    timestamps: true,
  },
);

export { DomainModel, AssignDomainsModel };
