import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { FileBlob, SpreadsheetFile } from "@oai/artifact-tool";

const toolsDir = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(toolsDir, "..");
const inputPath = path.join(root, "records", "Valour_HUB_Records.xlsx");
const outputDir = path.join(root, "outputs", "valour-hub-release-20260721");
const previewDir = path.join(outputDir, "previews");
const outputPath = path.join(outputDir, "Valour_HUB_Records.xlsx");

await fs.mkdir(previewDir, { recursive: true });

const input = await FileBlob.load(inputPath);
const workbook = await SpreadsheetFile.importXlsx(input);
const sheets = [
  "Summary",
  "Employees",
  "Attendance",
  "Tasks",
  "Task Comments",
  "Clients",
  "Client Planner",
  "Leave Requests",
  "Content Scheduler",
  "Approvals",
  "Meetings",
  "Finance",
  "Audit Log",
];

const summaryCheck = await workbook.inspect({
  kind: "table",
  range: "Summary!A1:F14",
  include: "values,formulas",
  tableMaxRows: 14,
  tableMaxCols: 6,
  maxChars: 5000,
});

const employeeCheck = await workbook.inspect({
  kind: "table",
  range: "Employees!A1:K8",
  include: "values,formulas",
  tableMaxRows: 8,
  tableMaxCols: 11,
  maxChars: 6000,
});

const errors = await workbook.inspect({
  kind: "match",
  searchTerm: "#REF!|#DIV/0!|#VALUE!|#NAME\\?|#N/A",
  options: { useRegex: true, maxResults: 300 },
  summary: "final formula error scan",
  maxChars: 3000,
});

for (const sheetName of sheets) {
  const preview = await workbook.render({
    sheetName,
    autoCrop: "all",
    scale: 1,
    format: "png",
  });
  const safeName = sheetName.toLowerCase().replaceAll(" ", "-");
  await fs.writeFile(
    path.join(previewDir, `${safeName}.png`),
    new Uint8Array(await preview.arrayBuffer()),
  );
}

const output = await SpreadsheetFile.exportXlsx(workbook);
await output.save(outputPath);

console.log(JSON.stringify({
  outputPath,
  sheets,
  summary: summaryCheck.ndjson,
  employees: employeeCheck.ndjson,
  errors: errors.ndjson,
}, null, 2));
