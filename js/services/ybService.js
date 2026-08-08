/**
 * STATSKELANTAN - YB CONSTITUENCY & PERFORMANCE SERVICE
 * Dynamically loads Parliament (14) & DUN (45) YB Profiles from /data/wakil-rakyat.json.
 */

export const YB_COORDINATES = {
  // Parlimen Centroids (14 Kerusi)
  'P019': [6.1700, 102.1650], // Tumpat
  'P020': [6.1680, 102.2850], // Pengkalan Chepa
  'P021': [6.1254, 102.2381], // Kota Bharu
  'P022': [6.0420, 102.1400], // Pasir Mas
  'P023': [6.0180, 101.9780], // Rantau Panjang
  'P024': [6.0833, 102.2833], // Kubang Kerian
  'P025': [6.0500, 102.3850], // Bachok
  'P026': [5.9575, 102.2478], // Ketereh
  'P027': [5.8167, 102.1500], // Tanah Merah
  'P028': [5.8333, 102.4000], // Pasir Puteh
  'P029': [5.7667, 102.2167], // Machang
  'P030': [5.6978, 101.8451], // Jeli
  'P031': [5.5333, 102.2000], // Kuala Krai
  'P032': [4.8833, 101.9667], // Gua Musang

  // DUN Centroids (45 Kerusi - Accurate Land Coordinates)
  'N01': [6.2020, 102.1400], // Pengkalan Kubor
  'N02': [6.1720, 102.1350], // Kelaboran
  'N03': [6.1150, 102.2150], // Pasir Pekan
  'N04': [6.1160, 102.1950], // Wakaf Bharu
  'N05': [6.1650, 102.2650], // Kijang
  'N06': [6.1550, 102.3050], // Chempaka
  'N07': [6.1150, 102.2850], // Panchor
  'N08': [6.1380, 102.2420], // Tanjong Mas
  'N09': [6.1240, 102.2360], // Kota Lama
  'N10': [6.0920, 102.2420], // Bunut Payong
  'N11': [6.0620, 102.1850], // Tendong
  'N12': [6.0380, 102.1420], // Pengkalan Pasir
  'N13': [6.0750, 102.1050], // Meranti
  'N14': [5.9750, 102.1350], // Chetok
  'N15': [6.0150, 102.0300], // Gual Periok
  'N16': [6.0120, 101.9780], // Apam Putra
  'N17': [6.0480, 102.2250], // Salor
  'N18': [6.0550, 102.2720], // Pasir Tumboh
  'N19': [6.0880, 102.2920], // Demit
  'N20': [6.0850, 102.3650], // Tawang
  'N21': [6.0620, 102.3950], // Pantai Irama
  'N22': [6.0080, 102.3720], // Jelawat
  'N23': [6.0150, 102.2950], // Melor
  'N24': [5.9650, 102.2480], // Kadok
  'N25': [5.9100, 102.2350], // Kok Lanas
  'N26': [5.8650, 102.1480], // Bukit Panau
  'N27': [5.7750, 102.0550], // Gual Ipoh
  'N28': [5.8150, 101.9950], // Kemahang
  'N29': [5.8950, 102.3220], // Selising
  'N30': [5.8350, 102.4020], // Limbongan
  'N31': [5.8150, 102.4450], // Semerak
  'N32': [5.8080, 102.3650], // Gaal
  'N33': [5.8650, 102.2320], // Pulai Chondong
  'N34': [5.7050, 102.1550], // Temangan
  'N35': [5.7550, 102.2450], // Kemuning
  'N36': [5.8180, 101.9020], // Bukit Bunga
  'N37': [5.7380, 101.8820], // Air Lanas
  'N38': [5.4500, 101.9200], // Kuala Balah
  'N39': [5.5480, 102.2450], // Mengkebang
  'N40': [5.5350, 102.2000], // Guchil
  'N41': [5.3750, 102.2280], // Manek Urai
  'N42': [5.3780, 102.0120], // Dabong
  'N43': [5.0500, 101.8800], // Nenggiri
  'N44': [5.0200, 102.1500], // Paloh
  'N45': [4.8800, 101.9620]  // Galas
};

export class YBService {
  static parlData = [];
  static dunData = [];
  static loaded = false;

  static getPartyColor(party) {
    switch ((party || '').toUpperCase()) {
      case 'PAS':
        return '#16A34A'; // Green
      case 'AMANAH':
        return '#F97316'; // Orange
      case 'UMNO':
        return '#1D4ED8'; // Blue
      case 'BERSATU':
        return '#E11D48'; // Rose Red
      case 'BEBAS':
      default:
        return '#6B7280'; // Gray
    }
  }

  static async loadData() {
    if (this.loaded) return;

    try {
      let json = null;
      try {
        const resEnriched = await fetch('./data/wakil-rakyat-enriched.json');
        if (resEnriched.ok) {
          json = await resEnriched.json();
        }
      } catch (e) {
        console.warn('wakil-rakyat-enriched.json not found, falling back to wakil-rakyat.json');
      }

      if (!json) {
        const res = await fetch('./data/wakil-rakyat.json');
        if (res.ok) {
          json = await res.json();
        }
      }

      if (json) {
        this.parlData = (json.parlimen || []).map(p => {
          const ed = p.enriched_data || {};
          const cd = ed.contact_details || {};
          const sm = ed.social_media || {};

          const officeAddr = cd.service_center_address || `Pejabat Khidmat Ahli Parlimen ${p.name}, Kelantan`;
          const mapUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(officeAddr)}`;
          const phoneNum = cd.office_phone || null;
          const waNum = cd.whatsapp_hotline ? cd.whatsapp_hotline.replace(/[^\d]/g, '') : null;
          const waUrl = waNum ? `https://wa.me/${waNum}?text=Salam%20YB%20${encodeURIComponent(p.representative)},%20saya%20pengundi%20Parlimen%20${encodeURIComponent(p.name)}` : `https://wa.me/60190000000?text=Salam%20YB%20${encodeURIComponent(p.representative)},%20saya%20pengundi%20Parlimen%20${encodeURIComponent(p.name)}`;

          const meta = ed.metadata || {};
          const sources = meta.primary_sources || [];
          const parlimenUrl = sources.find(s => typeof s === 'string' && s.includes('parlimen.gov.my')) || `https://www.parlimen.gov.my/profile-ahli.html?uweb=dr`;

          return {
            code: p.code,
            name: p.name,
            coordinates: YB_COORDINATES[p.code] || [6.1254, 102.2381],
            mp: {
              code: p.code,
              seatName: p.name,
              name: `YB ${p.representative}`,
              party: `${p.party}${p.coalition ? ' (' + p.coalition + ')' : ''}`,
              rawParty: p.party,
              partyBadgeColor: this.getPartyColor(p.party),
              title: `Ahli Parlimen ${p.code} ${p.name}`,
              photoUrl: `https://www.parlimen.gov.my/images/webuser/ahli/2022/${p.code}.jpg`,
              parlimenUrl: parlimenUrl,
              officeAddress: officeAddr,
              mapUrl: mapUrl,
              phone: phoneNum,
              whatsapp: waUrl,
              email: cd.official_email || `${p.code.toLowerCase()}@parlimen.gov.my`,
              social: {
                facebook: sm.facebook || null,
                instagram: sm.instagram || null,
                tiktok: sm.tiktok || null,
                xTwitter: sm.x_twitter || null,
                youtube: sm.youtube || null
              }
            }
          };
        });

        this.dunData = (json.dun || []).map(d => {
          const ed = d.enriched_data || {};
          const cd = ed.contact_details || {};
          const sm = ed.social_media || {};

          const officeAddr = cd.service_center_address || `Pejabat Khidmat ADUN ${d.name}, Kelantan`;
          const mapUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(officeAddr)}`;
          const phoneNum = cd.office_phone || null;
          const waNum = cd.whatsapp_hotline ? cd.whatsapp_hotline.replace(/[^\d]/g, '') : null;
          const waUrl = waNum ? `https://wa.me/${waNum}?text=Salam%20YB%20${encodeURIComponent(d.representative)},%20saya%20pengundi%20DUN%20${encodeURIComponent(d.name)}` : `https://wa.me/60190000000?text=Salam%20YB%20${encodeURIComponent(d.representative)},%20saya%20pengundi%20DUN%20${encodeURIComponent(d.name)}`;

          return {
            code: d.code,
            name: d.name,
            coordinates: YB_COORDINATES[d.code] || [6.1254, 102.2381],
            adun: {
              code: d.code,
              seatName: d.name,
              name: `YB ${d.representative}`,
              party: `${d.party}${d.coalition ? ' (' + d.coalition + ')' : ''}`,
              rawParty: d.party,
              partyBadgeColor: this.getPartyColor(d.party),
              title: `ADUN ${d.code} ${d.name}`,
              photoUrl: `https://ui-avatars.com/api/?name=${encodeURIComponent(d.representative)}&background=${this.getPartyColor(d.party).replace('#', '')}&color=fff`,
              officeAddress: officeAddr,
              mapUrl: mapUrl,
              phone: phoneNum,
              whatsapp: waUrl,
              email: cd.official_email || `${d.code.toLowerCase()}@kelantan.gov.my`,
              social: {
                facebook: sm.facebook || null,
                instagram: sm.instagram || null,
                tiktok: sm.tiktok || null,
                xTwitter: sm.x_twitter || null,
                youtube: sm.youtube || null
              }
            }
          };
        });

        this.loaded = true;
      }
    } catch (err) {
      console.error('Gagal memuatkan data YB:', err);
    }
  }

  static getAllParliaments() {
    return this.parlData;
  }

  static getAllDUNs() {
    return this.dunData;
  }

  static getConstituencyByDistrict(districtName) {
    if (!districtName) return null;
    const cleanName = districtName.toLowerCase();

    const dunMatch = this.dunData.find(d => d.name.toLowerCase().includes(cleanName));
    const parlMatch = this.parlData.find(p => p.name.toLowerCase().includes(cleanName));

    return {
      parliament: parlMatch || this.parlData[2] || null,
      dun: dunMatch || this.dunData[0] || null
    };
  }

  static getDistrictPartyInfo(districtName) {
    if (!districtName) {
      return { party: 'BEBAS', color: '#6B7280', mpName: '', seatName: '' };
    }
    const clean = districtName.toLowerCase().trim();

    const parlMatch = this.parlData.find(p => 
      p.name.toLowerCase().includes(clean) || clean.includes(p.name.toLowerCase())
    );

    if (parlMatch && parlMatch.mp) {
      return {
        party: parlMatch.mp.rawParty || 'PAS',
        color: parlMatch.mp.partyBadgeColor || '#16A34A',
        mpName: parlMatch.mp.name,
        seatName: parlMatch.name,
        code: parlMatch.code
      };
    }

    return {
      party: 'PAS',
      color: '#16A34A',
      mpName: 'YB Kelantan',
      seatName: districtName,
      code: ''
    };
  }
}
