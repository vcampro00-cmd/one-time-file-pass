export type IPhoneModel = "7" | "8" | "se2020" | "11";

export const IPHONE_MODEL_LABELS: Record<IPhoneModel, string> = {
  "7": "iPhone 7",
  "8": "iPhone 8",
  se2020: "iPhone SE 2020",
  "11": "iPhone 11",
};

export const IPHONE_MODEL_PRICE_EUR: Record<IPhoneModel, number> = {
  "7": 70,
  "8": 95,
  se2020: 150,
  "11": 150,
};

export const IPHONE_MODEL_PRICE_LOOKUP: Record<IPhoneModel, string> = {
  "7": "access_code_10min_eur",
  "8": "access_code_iphone8_eur",
  se2020: "access_code_se2020_eur",
  "11": "access_code_iphone11_eur",
};

export function isIPhoneModel(value: unknown): value is IPhoneModel {
  return value === "7" || value === "8" || value === "se2020" || value === "11";
}

export function isCertificationOnlyModel(model: IPhoneModel | null): model is "se2020" | "11" {
  return model === "se2020" || model === "11";
}

export function modelFromPriceLookupKey(value: string | null | undefined): IPhoneModel | null {
  const entry = (Object.entries(IPHONE_MODEL_PRICE_LOOKUP) as [IPhoneModel, string][]).find(([, key]) => key === value);
  return entry?.[0] ?? null;
}

// A purchased model always wins over a visitor's selection.
export function resolveAccessModel(purchased: unknown, selected: unknown): IPhoneModel | null {
  return isIPhoneModel(purchased) ? purchased : isIPhoneModel(selected) ? selected : null;
}

export function fileMatchesModel(fileModel: string, model: IPhoneModel | null): boolean {
  if (isCertificationOnlyModel(model)) return false;
  return model === null || fileModel === "all" || fileModel === model;
}
