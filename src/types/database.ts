// Placeholder database types - regenerate with `npm run types`
export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json }
  | Json[];

type TableSchemas = Record<string, Record<string, Json>>;
type ViewSchemas = Record<string, Record<string, Json>>;
type FunctionSchemas = Record<
  string,
  {
    Args: Record<string, Json>;
    Returns: Json;
  }
>;
type EnumSchemas = Record<string, readonly string[]>;

export type Database = {
  public: {
    Tables: TableSchemas;
    Views: ViewSchemas;
    Functions: FunctionSchemas;
    Enums: EnumSchemas;
  };
};
