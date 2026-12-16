import type { Governorate, Region } from "@/generated/prisma/enums";

// الإقليم يُشتق من المحافظة على الخادم ولا يُؤخذ من المستخدم.
// النوع Record يضمن أن المحافظات السبع والعشرين كلها معرّفة.
export const REGION_BY_GOVERNORATE: Record<Governorate, Region> = {
  CAIRO: "GREATER_CAIRO",
  GIZA: "GREATER_CAIRO",
  QALYUBIA: "GREATER_CAIRO",
  ALEXANDRIA: "DELTA",
  BEHEIRA: "DELTA",
  KAFR_EL_SHEIKH: "DELTA",
  GHARBIA: "DELTA",
  MONUFIA: "DELTA",
  DAKAHLIA: "DELTA",
  DAMIETTA: "DELTA",
  SHARQIA: "DELTA",
  PORT_SAID: "DELTA",
  ISMAILIA: "DELTA",
  SUEZ: "DELTA",
  FAYOUM: "UPPER_EGYPT",
  BENI_SUEF: "UPPER_EGYPT",
  MINYA: "UPPER_EGYPT",
  ASYUT: "UPPER_EGYPT",
  SOHAG: "UPPER_EGYPT",
  QENA: "UPPER_EGYPT",
  LUXOR: "UPPER_EGYPT",
  ASWAN: "UPPER_EGYPT",
  RED_SEA: "UPPER_EGYPT",
  NORTH_SINAI: "SINAI",
  SOUTH_SINAI: "SINAI",
  MATROUH: "WESTERN_DESERT",
  NEW_VALLEY: "WESTERN_DESERT",
};
