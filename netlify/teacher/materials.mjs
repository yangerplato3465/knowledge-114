import { materialBranch, materialContents, maxMaterialBytes, validMaterialName } from '../../src/features/materials/contract.ts';

export function json(data, status = 200, headers = {}) {
  return Response.json(data, { status, headers: { 'Cache-Control': 'no-store', ...headers } });
}

const problem = (message, status) => json({ message }, status);
const validSha = sha => typeof sha === 'string' && /^[a-f\d]{40,64}$/i.test(sha);

export async function handleMaterials(request, credential, fetcher) {
  if (!credential) return problem('素材管理尚未設定 GitHub 寫入服務。', 503);
  const send = (url, options = {}) => fetcher(url, { ...options,
    redirect: 'error', signal: AbortSignal.any([request.signal, AbortSignal.timeout(12_000)]),
    headers: { Accept: 'application/vnd.github+json', Authorization: `Bearer ${credential}`, 'Content-Type': 'application/json' },
  });

  if (request.method === 'GET') {
    const result = await send(`${materialContents}?ref=${materialBranch}`);
    if (result.status === 404) return json([]);
    if (!result.ok) return problem('暫時無法載入素材清單。', 502);
    return json(await result.json());
  }

  if (!/^application\/json(?:\s*;|$)/i.test(request.headers.get('Content-Type') || '')) return problem('資料格式有誤。', 415);
  const input = await request.json().catch(() => null);
  if (!validMaterialName(input?.name)) return problem('檔名不合法。', 400);
  const url = `${materialContents}/${encodeURIComponent(input.name)}`;
  const write = (method, body) => send(url, { method, body: JSON.stringify({ ...body, branch: materialBranch }) });
  const mutationProblem = (status, operation) => status === 409 || status === 422 || (status === 404 && operation === '刪除')
    ? problem('素材已被其他操作更新，請重新整理後再試。', 409)
    : problem(`${operation}失敗，請稍後再試。`, 502);

  if (request.method === 'DELETE') {
    if (!validSha(input.sha)) return problem('無法確認現有檔案。', 400);
    const result = await write('DELETE', { sha: input.sha, message: `刪除素材：${input.name}` });
    return result.ok ? json({ message: '已刪除' }) : mutationProblem(result.status, '刪除');
  }

  if (typeof input.content !== 'string') return problem('無法讀取檔案。', 400);
  if (input.content.length > 4 * Math.ceil(maxMaterialBytes / 3)) return problem('每個檔案上限為 4 MB。', 413);
  const bytes = Buffer.from(input.content, 'base64');
  if (bytes.length > maxMaterialBytes) return problem('每個檔案上限為 4 MB。', 413);
  if (bytes.toString('base64') !== input.content) return problem('無法讀取檔案。', 400);

  const existing = await send(`${url}?ref=${materialBranch}`);
  let sha;
  if (existing.ok) {
    const file = await existing.json().catch(() => null);
    if (file?.type !== 'file' || !validSha(file.sha)) return problem('無法確認現有檔案，請重新整理後再試。', 409);
    sha = file.sha;
  } else if (existing.status !== 404) return problem('無法確認現有檔案，請稍後再試。', 502);

  const result = await write('PUT', { sha, content: input.content, message: `上傳素材：${input.name}` });
  return result.ok ? json({ message: sha ? '已更新' : '完成' }) : mutationProblem(result.status, '上傳');
}
