export function parseFeature(text, file) {
  const scenarios = [];
  let step;
  for (const [index, raw] of text.split('\n').entries()) {
    const line = raw.trim();
    const where = `${file}:${index + 1}`;
    if (!line || line.startsWith('#') || line.startsWith('Feature:')) continue;
    const scenario = line.match(/^Scenario: (.+)$/);
    const keyword = line.match(/^(Given|When|Then|And) (.+)$/);
    if (scenario) {
      scenarios.push({ name: scenario[1], steps: [], where });
      step = undefined;
    } else if (keyword && scenarios.length) {
      step = { keyword: keyword[1], text: keyword[2], rows: [], where };
      scenarios.at(-1).steps.push(step);
    } else if (line.startsWith('|') && line.endsWith('|') && step) {
      step.rows.push(line.slice(1, -1).split(/(?<!\\)\|/).map(cell => cell.trim().replaceAll('\\|', '|')));
    } else {
      throw new Error(`${where}: cannot parse: ${line}`);
    }
  }
  return scenarios.map(entry => {
    if (!entry.steps.some(item => item.keyword === 'Then')) throw new Error(`${entry.where}: scenario has no Then`);
    return entry;
  });
}

export const records = rows => rows.slice(1).map(row => Object.fromEntries(rows[0].map((key, i) => [key, row[i]])));
