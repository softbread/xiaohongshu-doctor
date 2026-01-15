import express, { Request, Response } from 'express';
import cors from 'cors';
import Anthropic from '@anthropic-ai/sdk';
import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: process.env.NODE_ENV === 'production' ? './.env' : '../.env.local' });

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

// Initialize Anthropic client
const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

// Store the skill ID after uploading
let skillId: string | null = process.env.SKILL_ID || null;

interface AnalyzeRequest {
  noteContent: string;
}

interface AnalyzeResponse {
  success: boolean;
  data?: any;
  error?: string;
}

// Health check endpoint
app.get('/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok', skillId });
});

// Analyze note endpoint using Claude Skills
app.post('/api/analyze', async (req: Request<{}, {}, AnalyzeRequest>, res: Response) => {
  const { noteContent } = req.body;
  console.log(`Received analyze request. Content length: ${noteContent?.length || 0}`);
  
  try {
    if (!noteContent || typeof noteContent !== 'string') {
      res.status(400).json({ success: false, error: 'noteContent is required' });
      return;
    }

    if (!skillId) {
      console.log('No skillId, using fallback streaming');
      res.setHeader('Content-Type', 'text/plain; charset=utf-8');
      res.setHeader('Cache-Control', 'no-cache');
      res.setHeader('Connection', 'keep-alive');

      try {
        const stream = anthropic.messages
          .stream({
            model: 'claude-sonnet-4-5-20250929',
            max_tokens: 4096,
            system: `# 小红书笔记分析专家

你是一个专业的小红书内容分析专家。请对用户提供的笔记草稿进行深度分析。
请直接返回 Markdown 格式的报告，包含以下部分：
1. 总体评分与表现
2. 爆款潜力分析
3. 标题与封面建议
4. 关键词优化建议
5. 敏感词/违规风险检查
6. 结构与排版建议
7. 优化后的版本展示`,
            messages: [{ role: 'user', content: `请分析这份小红书笔记：\n\n${noteContent}` }],
          })
          .on('text', (text) => {
            console.log('Sending text chunk...');
            res.write(text);
          });

        await stream.finalMessage();
        res.end();
        console.log('Stream ended');
      } catch (streamError) {
        console.error('Streaming error (fallback):', streamError);
        res.write(`\n\n[Analysis interrupted: ${streamError instanceof Error ? streamError.message : 'Unknown error'}]`);
        res.end();
      }
      return;
    }

    console.log(`Using skill: ${skillId}`);
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');

    try {
      // The 'skills' beta strictly requires 'code_execution-2025-08-25' beta AND the tool definition.
      // We provide the tool to satisfy the API, but prompt the model to ignore it for this text-only task.
      const stream = anthropic.beta.messages.stream({
        model: 'claude-sonnet-4-5-20250929',
        max_tokens: 8192,
        betas: ['code-execution-2025-08-25', 'skills-2025-10-02'],
        container: {
          skills: [{ type: 'custom', skill_id: skillId, version: 'latest' }],
        },
        tools: [{ type: 'code_execution_20250825', name: 'code_execution' }],
        system: "你是一個小紅書筆記分析專家。此任務僅需文本分析，**請勿使用**任何代碼執行工具。請直接輸出 Markdown 格式的分析報告，包含標題優化、關鍵詞建議與合规性檢查。",
        messages: [{ role: 'user', content: `分析小红书笔记：\n\n${noteContent}` }],
      });

      // Send an initial status message to show the connection is alive
      res.write('> 正在啟動分析技能...\n\n');

      stream.on('text', (text) => {
        res.write(text);
      });
      
      stream.on('streamEvent', (event) => {
        if(event.type === 'message_stop') {
           console.log('Message stopped');
        }
      });

      stream.on('error', (error) => {
        console.error('Stream error:', error);
        res.write(`\n\n[Error: ${error.message}]`);
      });

      await stream.finalMessage();
      res.end();
      console.log('Skill stream ended');
    } catch (skillStreamError) {
      console.error('Streaming error (skill):', skillStreamError);
      const errorMessage = skillStreamError instanceof Error ? skillStreamError.message : 'Unknown error';
      res.write(`\n\n[Analysis interrupted due to skill execution error: ${errorMessage}]`);
      res.end();
    }
  } catch (error) {
    console.error('Analysis error:', error);
    if (!res.headersSent) {
      res.status(500).json({
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    } else {
      res.end();
    }
  }
});

// Set skill ID endpoint (for after uploading)
app.post('/api/set-skill', (req: Request<{}, {}, { skillId: string }>, res: Response) => {
  const { skillId: newSkillId } = req.body;
  if (newSkillId) {
    skillId = newSkillId;
    res.json({ success: true, skillId });
  } else {
    res.status(400).json({ success: false, error: 'skillId is required' });
  }
});

// Serve static files from the React app
// In production (compiled), __dirname is server/dist/, so we need ../../dist
// In development (tsx), __dirname is server/, so we need ../dist
// Use path.resolve to handle both cases correctly
const distPath = path.resolve(__dirname, '../../dist');

app.use(express.static(distPath));

// The "catchall" handler: for any request that doesn't
// match one above, send back React's index.html file.
app.get('*', (_req, res) => {
  res.sendFile(path.join(distPath, 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
  console.log(`Serving static files from: ${distPath}`);
  console.log(`Skill ID: ${skillId || 'Not set - using system prompt fallback'}`);
});
