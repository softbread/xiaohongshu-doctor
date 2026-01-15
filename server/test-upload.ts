
import Anthropic from '@anthropic-ai/sdk';
import * as fs from 'fs';
import * as path from 'path';
import dotenv from 'dotenv';
dotenv.config({ path: '../.env.local' });

async function test() {
  const form = new FormData();
  form.append('display_title', 'Test Skill');
  const buffer = fs.readFileSync('../skill_extracted/xiaohongshu-note-analyzer/SKILL.md');
  const file = new File([buffer], 'xiaohongshu-note-analyzer/SKILL.md', { type: 'text/markdown' });
  form.append('files[]', file);
  
  try {
    const res = await fetch('https://api.anthropic.com/v1/skills', {
      method: 'POST',
      headers: {
        'x-api-key': process.env.ANTHROPIC_API_KEY as string,
        'anthropic-beta': 'skills-2025-10-02',
        'anthropic-version': '2023-06-01'
      },
      body: form
    });
    console.log(res.status, await res.json());
  } catch (e) {
    console.error(e);
  }
}
test();
