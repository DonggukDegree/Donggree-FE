// [CI] 공개 파일과 원본 자산을 검사한다. 화면에서 내려받지 않는 편집용 원본도 추가 시 검토한다.
import { execFileSync } from 'node:child_process';
import { existsSync, lstatSync, readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';

const failures = [];
function check(name, bytes, limit) {
  if (bytes > limit * 1024) failures.push(`${name} ${Math.ceil(bytes / 1024)} KiB > ${limit} KiB`);
}

// 기존 고해상도 편집 원본만 현재 크기까지 허용. 첫 화면에서 요청하면 별도의 모바일 전송량 검사 대상이다.
const originals = new Map([
  ['awards/HeirofLightOTFBold.otf', 810],
  ['awards/HeirofLightOTFRegular.otf', 796],
  ['mandalart/NanumHyeogICe.woff2', 3356],
  ['mandalart/NanumYeonJiCe.woff2', 2815],
  ['mandalart/GmarketSansMedium.otf', 848],
  ['mandalart/GowunBatang-Regular.woff2', 524],
  ['mandalart/stickers.png', 1781],
  ['mandalart/paper1.webp', 465],
  ['mandalart/paper2.webp', 337],
  ['mandalart/pair2.webp', 269],
]);
const files = execFileSync(
  'git',
  ['ls-files', '-z', '--cached', '--others', '--exclude-standard', '--', 'src', 'public'],
  {
    encoding: 'utf8',
  },
);
for (const file of files.split('\0')) {
  if (!file || !existsSync(file)) continue;
  const font = /\.(woff2?|[ot]tf|eot)$/i.test(file);
  if (!font && !/\.(png|jpe?g|webp|gif|svg|ico|avif|bmp|apng)$/i.test(file)) continue;
  const limit = originals.get(file.replace(/^src\/assets\//, '')) ?? (font ? 128 : 256);
  check(file, lstatSync(file).size, limit);
}

// 정적 import를 재귀적으로 합산한다. 파일을 여러 청크로 쪼개도 공통 진입 비용이 사라지지 않는다.
const manifestPath = 'dist/.vite/manifest.json';
if (!existsSync(manifestPath)) throw new Error('pnpm build --manifest 실행 후 검사하세요.');
const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
const initial = new Set();
function collect(key) {
  const chunk = manifest[key];
  if (initial.has(chunk.file)) return;
  initial.add(chunk.file);
  chunk.css?.forEach((file) => initial.add(file));
  chunk.imports?.forEach(collect);
}
collect('index.html');
const gzip = (file) => gzipSync(readFileSync('dist/' + file)).length;
for (const [suffix, limit] of [
  ['.js', 210],
  ['.css', 42],
  ['.html', 20],
]) {
  const bytes =
    suffix === '.html'
      ? gzip('index.html')
      : [...initial].filter((file) => file.endsWith(suffix)).reduce((sum, file) => sum + gzip(file), 0);
  console.log(`공통 ${suffix} gzip ${(bytes / 1024).toFixed(1)} / ${limit} KiB`);
  check(suffix, bytes, limit);
}
if (failures.length) throw new Error('용량 초과\n' + failures.join('\n'));
