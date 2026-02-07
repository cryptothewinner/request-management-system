
import fs from 'fs';
import path from 'path';

const DB_DIR = path.join(process.cwd(), '.mock-data');
const DB_PATH = path.join(DB_DIR, 'tickets.json');

// Default initial mock data
const INITIAL_DATA = [
    {
        belge_no: '8000001234',
        konu: 'SAP Giriş Hatası',
        aciklama: 'Kullanıcı şifresi bloke olmuş.',
        posting_date: '/Date(1707312000000)/',
        created_by: 'AHMET.YILMAZ',
        changed_at: '/Date(1707315600000)/',
        tip: '01',
        tip_text: 'Incident',
        user_status: 'E0002',
        user_status_text: 'İşlemde',
        oncelik: '2',
        oncelik_text: 'Yüksek',
        cat2_id: 'CAT_SAP_BASIS',
        cat2_text: 'SAP Basis',
        cagndn_id: 'USER_ERROR',
        cagndn_text: 'Kullanıcı Hatası',
        sistem: 'PRD',
        musteri: '0000000181',
        musteri_text: 'BTC Bilişim',
        danisman: '0000000182',
        danisman_text: 'Mehmet Danışman',
        etkullsay: '1',
        etkullsay_text: 'Tek Kullanıcı',
        etmustsay: '1',
        etmustsay_text: 'Tek Müşteri',
        NavTDanisman: { results: [] },
        NavTEkler: { results: [] }
    },
    {
        belge_no: '8000001235',
        konu: 'Yeni Yazıcı Tanımlama',
        aciklama: 'İK departmanına yeni yazıcı.',
        posting_date: '/Date(1707400000000)/',
        created_by: 'AYSE.DEMIR',
        changed_at: '/Date(1707400000000)/',
        tip: '02',
        tip_text: 'Change Request',
        user_status: 'E0001',
        user_status_text: 'Açık',
        oncelik: '3',
        oncelik_text: 'Orta',
        cat2_id: 'CAT_INFRA',
        cat2_text: 'Altyapı',
        cagndn_id: 'NEW_REQUEST',
        cagndn_text: 'Yeni İstek',
        sistem: 'GEN',
        musteri: '0000000181',
        musteri_text: 'BTC Bilişim',
        etkullsay: '3',
        etkullsay_text: 'Departman',
        etmustsay: '1',
        etmustsay_text: 'Tek Müşteri',
        NavTDanisman: { results: [] },
        NavTEkler: { results: [] }
    }
];

export const MockDb = {
    // Ensure DB file exists
    initialize: () => {
        if (!fs.existsSync(DB_DIR)) {
            fs.mkdirSync(DB_DIR, { recursive: true });
        }
        if (!fs.existsSync(DB_PATH)) {
            fs.writeFileSync(DB_PATH, JSON.stringify(INITIAL_DATA, null, 2), 'utf-8');
        }
    },

    // Read all tickets
    read: (): any[] => {
        try {
            MockDb.initialize();
            const data = fs.readFileSync(DB_PATH, 'utf-8');
            return JSON.parse(data);
        } catch (error) {
            console.error('MockDb Read Error:', error);
            return [];
        }
    },

    // Save all tickets
    write: (tickets: any[]) => {
        try {
            MockDb.initialize();
            fs.writeFileSync(DB_PATH, JSON.stringify(tickets, null, 2), 'utf-8');
        } catch (error) {
            console.error('MockDb Write Error:', error);
        }
    },

    // Add a single ticket
    addTicket: (ticket: any) => {
        const tickets = MockDb.read();
        tickets.unshift(ticket);
        MockDb.write(tickets);
        return ticket;
    },

    // Update a ticket
    updateTicket: (ticketId: string, updates: any) => {
        const tickets = MockDb.read();
        const index = tickets.findIndex((t: any) => t.belge_no === ticketId);

        if (index === -1) return null;

        tickets[index] = { ...tickets[index], ...updates };
        MockDb.write(tickets);
        return tickets[index];
    }
};
