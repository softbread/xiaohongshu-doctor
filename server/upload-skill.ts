import * as fs from 'fs';
import * as path from 'path';
import dotenv from 'dotenv';

dotenv.config({ path: '../.env.local' });

const API_KEY = process.env.ANTHROPIC_API_KEY;

async function uploadSkill() {
  const skillDir = path.join(__dirname, '..', 'skill_extracted', 'xiaohongshu-note-analyzer');

  if (!fs.existsSync(skillDir)) {
    console.error('Skill directory not found:', skillDir);
    process.exit(1);
  }

  const form = new FormData();
  form.append('display_title', 'XiaoHongShu Note Analyzer');

  function addFiles(dir: string, basePath: string = '') {
    const items = fs.readdirSync(dir);
    for (const item of items) {
      const fullPath = path.join(dir, item);
      const relativePath = basePath ? `${basePath}/${item}` : `xiaohongshu-note-analyzer/${item}`;
      if (fs.statSync(fullPath).isDirectory()) {
        addFiles(fullPath, relativePath);
      } else {
        const buffer = fs.readFileSync(fullPath);
        const file = new File([buffer], relativePath, { type: item.endsWith('.md') ? 'text/markdown' : 'application/octet-stream' });
        form.append('files[]', file);
      }
    }
  }

  addFiles(skillDir);

  console.log('Uploading skill to Anthropic API...');

  try {
    const res = await fetch('https://api.anthropic.com/v1/skills', {
      method: 'POST',
      headers: {
        'x-api-key': API_KEY as string,
        'anthropic-beta': 'skills-2025-10-02',
        'anthropic-version': '2023-06-01'
      },
      body: form
    });

    const result = await (res.json() as Promise<any>);

    if (!res.ok) {
      throw new Error(`API Error: ${JSON.stringify(result)}`);
    }

    console.log('\n✅ Skill uploaded successfully!');
    console.log(`Skill ID: ${result.id}`);
    console.log(`Latest Version: ${result.latest_version}`);

    const envPath = path.join(__dirname, '..', '.env.local');
    let envContent = fs.readFileSync(envPath, 'utf8');
    if (envContent.includes('SKILL_ID=')) {
      envContent = envContent.replace(/SKILL_ID=.*/, `SKILL_ID=${result.id}`);
    } else {
      envContent += `\nSKILL_ID=${result.id}\n`;
    }
    fs.writeFileSync(envPath, envContent);
    console.log('\n✅ Skill ID has been updated in .env.local');

  } catch (error) {
    console.error('Failed to upload skill:', error);
    process.exit(1);
  }
}

uploadSkill();
