/**
 * Date Parsing & Status Categorization Utilities
 */

export function parseNoticeDates(tarikhText, day, month) {
  let startDate = null;
  let endDate = null;

  if (tarikhText) {
    const dateMatches = [...tarikhText.matchAll(/(\d{1,2})\/(\d{1,2})\/(\d{4})/g)];
    if (dateMatches.length >= 1) {
      const d1 = parseInt(dateMatches[0][1], 10);
      const m1 = parseInt(dateMatches[0][2], 10) - 1;
      const y1 = parseInt(dateMatches[0][3], 10);
      startDate = new Date(y1, m1, d1);

      if (dateMatches.length >= 2) {
        const d2 = parseInt(dateMatches[1][1], 10);
        const m2 = parseInt(dateMatches[1][2], 10) - 1;
        const y2 = parseInt(dateMatches[1][3], 10);
        endDate = new Date(y2, m2, d2, 23, 59, 59);
      } else {
        endDate = new Date(y1, m1, d1, 23, 59, 59);
      }
    }
  }

  if (!startDate && day && month) {
    const monthMap = {
      jan: 0, feb: 1, mar: 2, apr: 3, mei: 4, may: 4, jun: 5,
      jul: 6, ogos: 7, aug: 7, sep: 8, okt: 9, oct: 9, nov: 10, dis: 11, dec: 11
    };
    const mStr = month.toLowerCase().trim();
    let mIdx = -1;
    for (const [key, idx] of Object.entries(monthMap)) {
      if (mStr.includes(key)) {
        mIdx = idx;
        break;
      }
    }
    if (mIdx !== -1) {
      const dNum = parseInt(day, 10) || 1;
      const currentYear = new Date().getFullYear();
      startDate = new Date(currentYear, mIdx, dNum);
      endDate = new Date(currentYear, mIdx, dNum, 23, 59, 59);
    }
  }

  return { startDate, endDate };
}

export function getItemStatusCategory(item) {
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  if (item.startDate) {
    const itemStart = new Date(item.startDate);
    itemStart.setHours(0, 0, 0, 0);

    // Future start date -> Akan Datang
    if (itemStart > todayStart) {
      return 'upcoming';
    }

    if (item.endDate) {
      const itemEnd = new Date(item.endDate);
      itemEnd.setHours(23, 59, 59, 999);
      // End date in the past -> Arkib
      if (itemEnd < todayStart) {
        return 'archive';
      }
      return 'aktif';
    }

    if (item.status && item.status.includes('Tindakan')) {
      return 'aktif';
    }
    return 'archive';
  }

  if (item.status && item.status.includes('Tindakan')) {
    return 'aktif';
  }
  return 'archive';
}
