/**
 * Pre-start script: kiểm tra kết nối Supabase trước khi khởi động Next.js.
 * Nếu không kết nối được → hiển thị lỗi rõ ràng và thoát.
 */

import { readFileSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));

// Đọc .env.local để lấy SUPABASE_URL
function loadEnv() {
  try {
    const envPath = resolve(__dirname, '..', '.env.local');
    const content = readFileSync(envPath, 'utf-8');
    const vars = {};
    for (const line of content.split('\n')) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const [key, ...rest] = trimmed.split('=');
      vars[key.trim()] = rest.join('=').trim();
    }
    return vars;
  } catch {
    return {};
  }
}

const env = loadEnv();
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || env.NEXT_PUBLIC_SUPABASE_URL;

if (!supabaseUrl) {
  console.error('\n' + '='.repeat(60));
  console.error('❌  SUPABASE URL CHƯA ĐƯỢC CẤU HÌNH!');
  console.error('='.repeat(60));
  console.error('\n  Vui lòng tạo file .env.local với nội dung:');
  console.error('    NEXT_PUBLIC_SUPABASE_URL=http://localhost:8100');
  console.error('    NEXT_PUBLIC_SUPABASE_ANON_KEY=<your-anon-key>\n');
  process.exit(1);
}

async function checkDatabase() {
  const healthUrl = `${supabaseUrl.replace(/\/$/, '')}/rest/v1/`;

  console.log(`\n🔍  Đang kiểm tra kết nối Supabase tại: ${supabaseUrl} ...`);

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);

    const response = await fetch(healthUrl, {
      method: 'GET',
      headers: {
        'apikey': env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '',
        'Authorization': `Bearer ${env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ''}`,
      },
      signal: controller.signal,
    });

    clearTimeout(timeout);

    if (response.ok || response.status === 200) {
      console.log('✅  Kết nối Supabase thành công! Đang khởi động ứng dụng...\n');
      process.exit(0);
    } else {
      console.log(`⚠️  Supabase phản hồi với status ${response.status}, nhưng server đang chạy.`);
      console.log('✅  Tiếp tục khởi động ứng dụng...\n');
      process.exit(0);
    }
  } catch (error) {
    console.error('\n' + '='.repeat(60));
    console.error('❌  KHÔNG THỂ KẾT NỐI ĐẾN SUPABASE DATABASE!');
    console.error('='.repeat(60));
    console.error(`\n  URL: ${supabaseUrl}`);
    console.error(`  Lỗi: ${error.message || error}`);
    console.error('\n  👉  Vui lòng KHỞI ĐỘNG DATABASE trước khi chạy ứng dụng:');
    console.error('');
    console.error('     cd supabase-docker-temp');
    console.error('     docker compose up -d');
    console.error('');
    console.error('  Sau khi database đã sẵn sàng, chạy lại:');
    console.error('');
    console.error('     npm run dev');
    console.error('');
    console.error('='.repeat(60) + '\n');
    process.exit(1);
  }
}

checkDatabase();
