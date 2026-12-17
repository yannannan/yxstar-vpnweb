import { NextResponse } from 'next/server';
import { rows } from '@/lib/db';
import { privateHeaders, respondError } from '@/lib/http';
import { downloadSelection, validateDownloadUrl, type ClientDownload } from '@/lib/client-downloads';

export async function GET(request: Request) {
  try {
    const query = new URL(request.url).searchParams;
    const selected = downloadSelection(query.get('platform'), query.get('client'));
    const records = await rows<ClientDownload>('SELECT id,platform,client,label,architecture,version,url,kind,enabled,sort_order FROM vpn_client_downloads WHERE platform=? AND client=? AND enabled=1 ORDER BY sort_order,id', [selected.platform, selected.client]);
    const downloads = records.flatMap(item => {
      try { return [{ ...item, url: validateDownloadUrl(item.url) }]; }
      catch { return []; }
    });
    return NextResponse.json({ downloads }, { headers: privateHeaders });
  } catch (error) { return respondError(error); }
}
