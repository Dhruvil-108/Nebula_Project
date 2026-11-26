const fs = require('fs');
const path = require('path');

const rootDir = path.resolve(__dirname, '..');
const docsDir = path.join(rootDir, 'docs');

const files = [
  '00_discovery_summary.md',
  '01_project_overview.md',
  '02_requirements_specification.md',
  '03_system_architecture.md',
  '04_database_design.md',
  '05_api_reference.md',
  '06_module_recruitment.md',
  '07_module_expenses.md',
  '08_module_inventory.md',
  '09_module_crm.md',
  '10_ai_features.md',
  '11_security_and_compliance.md',
  '12_automation_and_integrations.md',
  '13_testing_and_quality.md',
  '14_setup_and_deployment.md',
  '15_results_challenges_future_scope.md',
  '16_user_manual.md',
  '17_glossary_and_references.md',
  '18_report_mapping.md'
];

let masterContent = `# NEBULA HUB — COMPLETE SYSTEM ARCHITECTURE & REPORT DOCUMENTATION

> **Academic Final-Year B.Tech CSE Project Report Specification**  
> **Institution:** Chandubhai S. Patel Institute of Technology (CSPIT), CHARUSAT  
> **Degree Target:** Bachelor of Technology in Computer Science & Engineering  
> **Project Title:** Nebula HUB — Multi-Tenant Enterprise Operations & Business Resource Planning (ERP) Platform  
> **Document Scope:** Complete Consolidated Technical Specification (Chapters 00 through 18)  
> **Date of Compilation:** November 2026  

---

## Master Table of Contents

`;

files.forEach((file, idx) => {
  const cleanName = file.replace(/^[0-9]+_/, '').replace(/\.md$/, '').replace(/_/g, ' ').toUpperCase();
  const anchor = file.replace(/\.md$/, '');
  masterContent += `${idx + 1}. [${cleanName}](#${anchor})\n`;
});

masterContent += '\n\n---\n\n';

for (const file of files) {
  const filePath = path.join(docsDir, file);
  if (fs.existsSync(filePath)) {
    const fileContent = fs.readFileSync(filePath, 'utf8');
    const anchor = `<a id="${file.replace(/\.md$/, '')}"></a>\n\n`;
    masterContent += anchor + fileContent.trim() + '\n\n---\n\n';
  } else {
    console.error('Warning: File not found:', filePath);
  }
}

const rootTarget = path.join(rootDir, 'NEBULA_ALL_DETAILS.md');
const docsTarget = path.join(docsDir, 'NEBULA_ALL_DETAILS.md');

fs.writeFileSync(rootTarget, masterContent, 'utf8');
fs.writeFileSync(docsTarget, masterContent, 'utf8');

console.log(`Successfully compiled NEBULA_ALL_DETAILS.md!`);
console.log(`Root output: ${rootTarget}`);
console.log(`Docs output: ${docsTarget}`);
console.log(`Total Document Length: ${masterContent.length} characters`);
