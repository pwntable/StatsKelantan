/**
 * STATSKELANTAN - MULTI-AGENCY PROJECT & TENDER SERVICE
 * Manages infrastructure projects across ECRL, JKR, AKSB, JPS, and PBT in Kelantan.
 */

export const MULTI_AGENCY_PROJECTS = [
  {
    id: 'PRJ-ECRL-01',
    title: 'Pembinaan Stesen & Rel ECRL Kota Bharu (MRL)',
    type: 'project',
    category: 'rail',
    leadAgency: 'Malaysia Rail Link (MRL) & CCCC',
    supervisingMinistry: 'Kementerian Pengangkutan (MOT)',
    district: 'Kota Bharu',
    parliament: 'P021 Kota Bharu',
    dun: 'N09 Kota Lama',
    coordinates: [6.1256, 102.2381],
    status: 'in_progress',
    progressPercent: 82.5,
    referenceUrl: 'https://www.mrl.com.my/',
    mapUrl: 'https://www.google.com/maps/search/?api=1&query=Stesen+ECRL+Kota+Bharu+Kelantan',
    tenderInfo: {
      tenderNo: 'MRL/TND/2023/104',
      awardedTo: 'China Communications Construction Company (CCCC) / Subkon Tempatan',
      valueMYR: 1450000000.00,
      awardedDate: '2022-06-15',
      targetCompletion: '2026-12-31'
    },
    description: 'Pembinaan stesen penumpang rel utama ECRL Kota Bharu bertaraf moden berserta depot penyelenggaraan.'
  },
  {
    id: 'PRJ-JKR-02',
    title: 'Naik Taraf & Turap Jalan JKR Kota Bharu - Pasir Puteh',
    type: 'project',
    category: 'road',
    leadAgency: 'JKR Kelantan',
    supervisingMinistry: 'Kementerian Kerja Raya (KKR)',
    district: 'Pasir Puteh',
    parliament: 'P027 Pasir Puteh',
    dun: 'N29 Selising',
    coordinates: [5.8333, 102.4000],
    status: 'in_progress',
    progressPercent: 65.0,
    referenceUrl: 'https://kelantan.jkr.gov.my/',
    mapUrl: 'https://www.google.com/maps/search/?api=1&query=Jalan+Kota+Bharu+Pasir+Puteh+Kelantan',
    tenderInfo: {
      tenderNo: 'JKR/KLT/T/2024/18',
      awardedTo: 'Pembinaan Kelantan Bina Sdn Bhd',
      valueMYR: 34500000.00,
      awardedDate: '2024-01-10',
      targetCompletion: '2025-11-30'
    },
    description: 'Naik taraf turapan premix jalan persekutuan 4 lorong serta pemasangan lampu jalan LED solar.'
  },
  {
    id: 'PRJ-JPS-03',
    title: 'Projek Lembangan Sungai Kelantan (PLSB Tebat Banjir Fasa 2)',
    type: 'project',
    category: 'flood',
    leadAgency: 'JPS Kelantan',
    supervisingMinistry: 'Kementerian Sumber Asli & Kelestarian Alam (NRES)',
    district: 'Pasir Mas',
    parliament: 'P022 Pasir Mas',
    dun: 'N13 Meranti',
    coordinates: [6.0439, 102.1435],
    status: 'in_progress',
    progressPercent: 54.0,
    referenceUrl: 'https://jps.kelantan.gov.my/',
    mapUrl: 'https://www.google.com/maps/search/?api=1&query=PLSB+Tebat+Banjir+Sungai+Kelantan+Pasir+Mas',
    tenderInfo: {
      tenderNo: 'JPS/KLT/PLSB/2023/05',
      awardedTo: 'Consortium Tebat Banjir Timur Sdn Bhd',
      valueMYR: 456000000.00,
      awardedDate: '2023-04-01',
      targetCompletion: '2027-05-31'
    },
    description: 'Pembinaan benteng ban banjir, rumah pam berkuasa tinggi, dan struktur kawalan alur sungai.'
  },
  {
    id: 'PRJ-AKSB-04',
    title: 'Pembinaan LRA Kg Puteh Fasa II & Tukar Paip Asbestos',
    type: 'project',
    category: 'water',
    leadAgency: 'Air Kelantan Sdn Bhd (AKSB)',
    supervisingMinistry: 'SPAN & Kerajaan Negeri Kelantan',
    district: 'Kota Bharu',
    parliament: 'P021 Kota Bharu',
    dun: 'N09 Kota Lama',
    coordinates: [6.1150, 102.2400],
    status: 'in_progress',
    progressPercent: 41.2,
    referenceUrl: 'https://airkelantan.com.my/notis-makluman-gangguan-bekalan-air/',
    mapUrl: 'https://www.google.com/maps/search/?api=1&query=LRA+Kg+Puteh+Kota+Bharu+Kelantan',
    tenderInfo: {
      tenderNo: 'AKSB/T/2024/09',
      awardedTo: 'Sumber Air Kelantan Hydro Sdn Bhd',
      valueMYR: 68000000.00,
      awardedDate: '2024-02-15',
      targetCompletion: '2026-08-31'
    },
    description: 'Pengantian paip lama asbestos cement (AC) sepanjang 45km dan pembinaan tangki simpanan air 10 MLD.'
  },
  {
    id: 'PRJ-MPKB-05',
    title: 'Naik Taraf Sistem Perparitan & Pembetungan Bandar Kota Bharu',
    type: 'project',
    category: 'building',
    leadAgency: 'MPKB-BRI (PBT)',
    supervisingMinistry: 'KPKT / SUK Kelantan',
    district: 'Kota Bharu',
    parliament: 'P021 Kota Bharu',
    dun: 'N08 Tanjong Mas',
    coordinates: [6.1300, 102.2450],
    status: 'completed',
    progressPercent: 100.0,
    referenceUrl: 'https://mpkb.kelantan.gov.my/',
    mapUrl: 'https://www.google.com/maps/search/?api=1&query=Bandar+Kota+Bharu+Kelantan',
    tenderInfo: {
      tenderNo: 'MPKB/VAL/2024/03',
      awardedTo: 'Bandaraya Kota Bharu Engineering Sdn Bhd',
      valueMYR: 12800000.00,
      awardedDate: '2023-09-01',
      targetCompletion: '2024-12-15'
    },
    description: 'Naik taraf parlimen longkang monsun di kawasan pusat bandar untuk mengelakkan banjir kilat.'
  }
];

export class ProjectService {
  static getAllProjects() {
    return MULTI_AGENCY_PROJECTS;
  }

  static getProjectsByCategory(category) {
    if (category === 'all') return MULTI_AGENCY_PROJECTS;
    return MULTI_AGENCY_PROJECTS.filter(p => p.category === category);
  }

  static getTotalInvestmentMYR() {
    return MULTI_AGENCY_PROJECTS.reduce((sum, p) => sum + (p.tenderInfo?.valueMYR || 0), 0);
  }

  static getActiveTendersCount() {
    return MULTI_AGENCY_PROJECTS.filter(p => p.status === 'in_progress').length;
  }
}
