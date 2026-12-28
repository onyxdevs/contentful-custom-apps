export type TRows = string[][];

export type TParsedTable = { rows: TRows; error?: undefined } | { rows?: undefined; error: string };
