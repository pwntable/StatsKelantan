import { ToastManager } from '../utils/toast.js';
import { parseNoticeDates } from '../utils/dateParser.js';

export class AKSBDataScraper {
  static async loadAllData() {
    ToastManager.show('Mengambil data 7 Kategori langsung dari WordPress API AKSB...', 'info');

    // Attempt Live API Fetch across all 7 Categories in parallel
    try {
      const [
        p22019Res,
        pembaikianRes,
        aktivitiRes,
        kerjaRes,
        tenderRes,
        mediaRes,
        buletinRes
      ] = await Promise.all([
        fetch('https://airkelantan.com.my/wp-json/wp/v2/pages/22019').catch(() => null),
        fetch('https://airkelantan.com.my/wp-json/wp/v2/posts?categories=93&per_page=50').catch(() => null),
        fetch('https://airkelantan.com.my/wp-json/wp/v2/posts?categories=91&per_page=50').catch(() => null),
        fetch('https://airkelantan.com.my/wp-json/wp/v2/posts?categories=89&per_page=50').catch(() => null),
        fetch('https://airkelantan.com.my/wp-json/wp/v2/tender?per_page=50').catch(() => null),
        fetch('https://airkelantan.com.my/wp-json/wp/v2/media-aksb?per_page=50').catch(() => null),
        fetch('https://airkelantan.com.my/wp-json/wp/v2/buletin?per_page=50').catch(() => null)
      ]);

      const p22019Data = p22019Res && p22019Res.ok ? await p22019Res.json() : null;
      const pembaikianData = pembaikianRes && pembaikianRes.ok ? await pembaikianRes.json() : [];
      const aktivitiData = aktivitiRes && aktivitiRes.ok ? await aktivitiRes.json() : [];
      const kerjaData = kerjaRes && kerjaRes.ok ? await kerjaRes.json() : [];
      const tenderData = tenderRes && tenderRes.ok ? await tenderRes.json() : [];
      const mediaData = mediaRes && mediaRes.ok ? await mediaRes.json() : [];
      const buletinData = buletinRes && buletinRes.ok ? await buletinRes.json() : [];

      if (p22019Data || pembaikianData.length || aktivitiData.length || kerjaData.length || tenderData.length) {
        const raw = {
          notis_gangguan: p22019Data?.content?.rendered || '',
          pembaikian: pembaikianData,
          aktiviti: aktivitiData,
          kerja_semasa: kerjaData,
          tender: tenderData,
          media: mediaData,
          buletin: buletinData
        };

        ToastManager.show('Data live 7 Kategori AKSB berjaya dimuatkan!', 'success');
        return this.parseScrapedData(raw);
      }
    } catch (e) {
      console.warn('Gagal mengambil data live API, mencuba fail tempatan...', e);
    }

    // Fallback: Fetch local backup file if live fetch fails
    try {
      const res = await fetch('./data/airkelantan_scraped.json');
      if (res.ok) {
        const raw = await res.json();
        ToastManager.show('Data backup tempatan berjaya dimuatkan!', 'info');
        return this.parseScrapedData(raw);
      }
    } catch (e) {
      console.error('Backup tempatan tidak tersedia:', e);
      ToastManager.show('Gagal memuatkan data AKSB.', 'warning');
    }

    return [];
  }

  static parseScrapedData(raw) {
    let allItems = [];

    // 1. Parse Page 22019 (Notis Gangguan Bekalan Air)
    if (raw && raw.notis_gangguan) {
      const parser = new DOMParser();
      const doc = parser.parseFromString(raw.notis_gangguan, 'text/html');
      
      let currentJajahan = 'Kota Bharu';
      const nodes = doc.querySelectorAll('.jajahan-heading, .notis-gangguan-bekalan');

      nodes.forEach((el, index) => {
        if (el.classList && el.classList.contains('jajahan-heading')) {
          let text = (el.textContent || '').replace(/\d+/g, '').trim();
          if (text) currentJajahan = text;
        } else if (el.classList && el.classList.contains('notis-gangguan-bekalan')) {
          const day = (el.querySelector('.not-day')?.textContent || '').trim();
          const month = (el.querySelector('.not-month')?.textContent || '').trim();
          const detailEl = el.querySelector('.gangguan-detail');
          
          const title = (detailEl?.querySelector('p:first-child')?.textContent || '').trim() || 'Gangguan Bekalan Air';
          let lokasi = '';
          let tarikhText = '';

          if (detailEl) {
            detailEl.querySelectorAll('p').forEach(p => {
              const pText = p?.textContent || '';
              if (pText.includes('Lokasi:')) lokasi = pText.replace(/Lokasi:\s*/i, '').trim();
              if (pText.includes('Tarikh:')) tarikhText = pText.replace(/Tarikh:\s*/i, '').trim();
            });
          }

          const panel = el.querySelector('.maklumat-lanjut');
          const status = (panel?.querySelector('.status-gangguan')?.textContent || '').trim() || 'Dalam Tindakan';
          const maklumatTambahan = (panel?.querySelector('.maklumat-tambahan')?.textContent || '').replace('MAKLUMAT TAMBAHAN', '').trim();
          const kawasanTerlibat = (panel?.querySelector('.kawasan-terlibat')?.textContent || '').replace('KAWASAN TERLIBAT', '').trim();

          let akaun = 0;
          if (kawasanTerlibat) {
            const accMatch = kawasanTerlibat.match(/(\+\/-|\b)\s*([\d,]+)\s*akaun/i) || kawasanTerlibat.match(/([\d,]+)/);
            if (accMatch) {
              const matchStr = accMatch[2] || accMatch[1] || accMatch[0];
              if (matchStr) {
                akaun = parseInt(matchStr.replace(/,/g, ''), 10) || 0;
              }
            }
          }

          const { startDate, endDate } = parseNoticeDates(tarikhText, day, month);

          allItems.push({
            id: `gangguan-${index}`,
            category: 'Notis Gangguan Bekalan Air',
            categorySlug: 'notis-gangguan',
            jajahan: currentJajahan,
            day, month, title, lokasi, tarikhText,
            status, maklumatTambahan, kawasanTerlibat, akaun,
            link: 'https://airkelantan.com.my/notis-makluman-gangguan-bekalan-air/',
            type: 'disruption',
            startDate, endDate
          });
        }
      });
    }

    // 2. Parse Posts & Custom Post Types (Pembaikian, Aktiviti, Kerja Semasa, Tender, Media, Buletin)
    const parsePosts = (postsArray, categoryName, categorySlug) => {
      if (!Array.isArray(postsArray)) return;
      postsArray.forEach((post, i) => {
        const rawTitle = post.title?.rendered || 'Berita AKSB';
        const title = rawTitle.replace(/&#8211;/g, '-').replace(/&#8217;/g, "'").replace(/<[^>]+>/g, '').trim();
        const htmlContent = post.content?.rendered || '';
        const plainText = (htmlContent || '').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').trim();
        const date = post.date ? new Date(post.date).toLocaleDateString('ms-MY') : '';
        const postDateObj = post.date ? new Date(post.date) : null;

        // Detect Jajahan from content
        let jajahan = 'Kelantan';
        for (const j of ['Kota Bharu', 'Kuala Krai', 'Tanah Merah', 'Tumpat', 'Machang', 'Pasir Puteh', 'Jeli', 'Gua Musang', 'Bachok', 'Pasir Mas']) {
          if (title.includes(j) || plainText.includes(j)) {
            jajahan = j;
            break;
          }
        }

        allItems.push({
          id: `${categorySlug}-${i}`,
          category: categoryName,
          categorySlug: categorySlug,
          jajahan: jajahan,
          day: date.split('/')[0] || '1',
          month: 'Berita',
          title: title,
          lokasi: jajahan,
          tarikhText: date,
          status: categorySlug === 'tender' ? 'Tender Resmi' : 'Makluman',
          maklumatTambahan: plainText.substring(0, 300) + '...',
          kawasanTerlibat: plainText.substring(0, 200),
          akaun: 0,
          link: post.link || 'https://airkelantan.com.my/berita-aksb/',
          type: 'news',
          startDate: postDateObj,
          endDate: postDateObj
        });
      });
    };

    parsePosts(raw.pembaikian, 'Pembaikian & Penyelenggaraan', 'pembaikian');
    parsePosts(raw.aktiviti, 'Aktiviti Semasa', 'aktiviti');
    parsePosts(raw.kerja_semasa, 'Kerja Semasa & Naik Taraf', 'kerja-semasa');
    parsePosts(raw.tender, 'Tender', 'tender');
    parsePosts(raw.media, 'Artikel & Media', 'media');
    parsePosts(raw.buletin, 'Buletin AKSB', 'buletin');

    return allItems;
  }
}
