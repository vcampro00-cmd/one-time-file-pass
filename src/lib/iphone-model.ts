export type IPhoneModel = "7" | "8";

export function isIPhoneModel(value: unknown): value is IPhoneModel {
  return value === "7" || value === "8";
}

// A purchased model always wins over a visitor's selection.
export function resolveAccessModel(purchased: unknown, selected: unknown): IPhoneModel | null {
  return isIPhoneModel(purchased) ? purchased : isIPhoneModel(selected) ? selected : null;
}

export function fileMatchesModel(fileModel: string, model: IPhoneModel | null): boolean {
  return model === null || fileModel === "all" || fileModel === model;
}