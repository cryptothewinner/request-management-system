
import { Ticket, TicketType, Priority } from '@prisma/client';
import { MockDb } from '../persistence/mockDb';
import {
    getSlaTargets,
    addBusinessMinutes,
    getCalendarForTicketType,
    calculateBusinessDuration,
    SLA_STATUS_BUCKETS,
    TicketSLA,
    CalendarId
} from '@/lib/config/slaConfig';

// --- ZITSM Data Structures ---

export interface ZitsmTicketData {
    OBJECT_ID?: string;
    PROCESS_TYPE?: string; // 'ZINC' | 'ZCR'
    DESCRIPTION?: string;   // Title/Description
    STATUS?: string;
    PRIORITY?: string;
    CATEGORY_ID?: string;
    ASSIGNEE_ID?: string;
    CUSTOMER_ID?: string;
    // Add other fields as needed
}

export interface ZitsmTicketDataX {
    OBJECT_ID?: 'X' | '';
    PROCESS_TYPE?: 'X' | '';
    DESCRIPTION?: 'X' | '';
    STATUS?: 'X' | '';
    PRIORITY?: 'X' | '';
    CATEGORY_ID?: 'X' | '';
    ASSIGNEE_ID?: 'X' | '';
    CUSTOMER_ID?: 'X' | '';
    sla_due_date?: string; // ISO Date string
}

export interface ZitsmResponse<T = any> {
    d: {
        results: T[];
    }
    // Or specific BAPI return structure
    RETURN?: {
        TYPE: 'S' | 'E' | 'W' | 'I';
        MESSAGE: string;
    }[];
}

export interface SapTicket {
    id: string;
    ticketNumber: string;
    title: string;
    description?: string;
    status: { name: string; code: string };
    priority?: { name: string };
    ticketType?: { name: string };
    createdAt?: Date;
    // Add other fields mapped from ZITSM
    category?: { id: string; name: string; icon: string };
    creator?: { name: string; avatar?: string };
    customer?: { id: string; name: string };
    callReason?: { id: string; name: string };
    assignments?: any[];
    comments?: any[];
    sla?: TicketSLA; // Advanced SLA Data
    supportTeam?: { id: string; name: string };
    impactUser?: string;
    impactCustomer?: string;
    refNo?: string;
    system?: string;
}

class SapServiceAdapter {
    private baseUrl: string;
    private auth: string;
    private isMock: boolean;

    constructor() {
        // Updated based on Fiori Network Trace (HTTPS + Port 50001)
        this.baseUrl = process.env.SAP_ODATA_URL || 'https://solmandev.btctr.local:50001/sap/opu/odata/sap/ZITSM_CR_INCIDENT_SRV';
        this.auth = Buffer.from(`${process.env.SAP_USER}:${process.env.SAP_PASSWORD}`).toString('base64');
        this.isMock = process.env.SAP_MOCK_MODE !== 'false';
    }

    private async callSapOData(entitySet: string, method: 'GET' | 'POST' | 'PUT' | 'PATCH', params?: any) {
        if (this.isMock) {
            return this.mockSapCall(entitySet, params);
        }

        // Add sap-client=666
        const separator = entitySet.includes('?') ? '&' : '?';
        const url = `${this.baseUrl}/${entitySet}${separator}sap-client=666`;

        // Handle HTTPS for internal certs (ignore unauthorized) if needed in Node
        const agent = this.baseUrl.startsWith('https') && typeof window === 'undefined'
            ? new (require('https').Agent)({ rejectUnauthorized: false })
            : undefined;

        const response = await fetch(url, {
            method,
            headers: {
                'Authorization': `Basic ${this.auth}`,
                'Content-Type': 'application/json',
                'Accept': 'application/json',
            },
            body: method !== 'GET' ? JSON.stringify(params) : undefined,
            // @ts-ignore - Next.js/Node fetch supports agent
            agent: agent
        });

        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`SAP API Error (${response.status}): ${errorText}`);
        }

        return response.json();
    }

    // --- Core ZITSM OData Functions ---

    async login(username: string): Promise<{ partnerType: string }> {
        // Entity: ItsmLoginSet
        const result = await this.callSapOData(`ItsmLoginSet('${username}')`, 'GET');
        return { partnerType: result.d?.PartnerType || 'Unknown' };
    }

    async createTicket(data: {
        // Required fields
        title: string,          // iv_konu
        description: string,    // iv_aciklama
        type: 'INCIDENT' | 'CR', // iv_tip: 01 or 02
        creatorId: string,      // For login context
        creatorRole?: string,   // For history logging

        // Optional fields (matching ABAP ZITSM_S_TICKET_CREATE_FM)
        priority?: string,      // iv_oncelik
        customerId?: string,    // iv_musteri (BP No)
        consultantId?: string,  // iv_danisman (BP No)
        systemId?: string,      // iv_sistem (Product ID)
        categoryId?: string,    // iv_cat2_id
        supportTeamId?: string, // iv_cat1_id (Destek Ekibi) - Mapped to Cat1
        callReasonId?: string,  // iv_cagrined_id
        urgency?: string,       // iv_etkullsay (Etkilenen Kullanıcı Sayısı)
        impact?: string,        // iv_etmustsay (Etkilenen Müşteri Sayısı)
        startDate?: string,     // iv_basl_tar
        targetDate?: string,    // iv_term_tar
        referenceNo?: string,   // iv_ref_no
        attachments?: Array<{   // it_ekler (ZITSM_TT_EKLER)
            ekname: string,     // Dosya adı
            ekdata: string      // Base64 encoded file content
        }>
    }) {
        // Entity: IncidentAndCRCreateSet
        // Maps to ABAP: ZITSM_FM_CREATE_TICKET

        // Build payload matching exact ABAP field names
        const payload: Record<string, unknown> = {
            // Required fields
            IvTip: data.type === 'INCIDENT' ? '01' : '02',
            IvKonu: data.title,
            IvAciklama: data.description,

            // Optional fields - only include if provided
            ...(data.priority && { IvOncelik: data.priority }),
            ...(data.customerId && { IvMusteri: data.customerId }),
            ...(data.consultantId && { IvDanisman: data.consultantId }),
            ...(data.systemId && { IvSistem: data.systemId }),
            ...(data.categoryId && { IvCat2Id: data.categoryId }), // Category -> Cat2
            ...(data.supportTeamId && { IvCat1Id: data.supportTeamId }), // Support Team -> Cat1
            ...(data.callReasonId && { IvCagrinedId: data.callReasonId }),
            ...(data.urgency && { IvEtkullsay: data.urgency }),
            ...(data.impact && { IvEtmustsay: data.impact }),
            ...(data.startDate && { IvBaslTar: data.startDate }),
            ...(data.targetDate && { IvTermTar: data.targetDate }),
            ...(data.referenceNo && { IvRefNo: data.referenceNo }),
            ...(data.creatorId && { IvCreator: data.creatorId }),
            ...(data.creatorRole && { IvCreatorRole: data.creatorRole }),
            ...(data.attachments && data.attachments.length > 0 && {
                ItEkler: data.attachments
            })
        };

        console.log('[SAP Create] Payload:', JSON.stringify(payload, null, 2));

        // Response will contain: EV_OBJECT_ID, EV_GUID, ET_RETURN
        return this.callSapOData('IncidentAndCRCreateSet', 'POST', payload);
    }

    async readTicket(ticketId: string) {
        // Entity: IncidentAndCRGetSet
        const result = await this.callSapOData(`IncidentAndCRGetSet('${ticketId}')`, 'GET');
        return this.mapZitsmToApp(result.d || result);
    }

    async getTicketList(userId: string): Promise<SapTicket[]> {
        // Pattern: GET_ENTITYSET with $filter=false and Expand
        if (this.isMock) return this.mockTicketList(userId);

        try {
            const path = `IncidentAndCRGetSet?$filter=false&$expand=NavTDanisman,NavTEkler,NavTFields`;
            const result = await this.callSapOData(path, 'GET');
            const headerRecords = result.d?.results || [];

            // Flatten all tickets from all header records (if multiple)
            const allTickets: any[] = [];
            headerRecords.forEach((header: any) => {
                if (header.NavTFields && header.NavTFields.results) {
                    allTickets.push(...header.NavTFields.results);
                }
            });

            return allTickets.map((t: any) => this.mapZitsmToApp(t));
        } catch (e) {
            console.error("List fetch failed (Filter=False strategy)", e);
            return [];
        }
    }

    async updateTicket(
        ticketId: string,
        userStatus?: string,  // iv_user_status
        updates?: {
            // IS_DATA fields (matching ZITSM_S_TICKET_UPDATE_FM)
            iv_konu?: string,           // Konu/Başlık
            iv_aciklama?: string,       // Açıklama
            iv_tip?: string,            // Tip (01/02)
            iv_oncelik?: string,        // Öncelik
            iv_musteri?: string,        // Müşteri BP
            iv_sistem?: string,         // Sistem
            iv_cat2_id?: string,        // Kategori (Cat2)
            iv_cat1_id?: string,        // Destek Ekibi (Cat1) - Check interface match
            iv_cagrined_id?: string,    // Çağrı Nedeni
            iv_etkullsay?: string,      // Urgency
            iv_etmustsay?: string,      // Impact
            iv_basl_tar?: string,       // Başlangıç tarihi
            iv_term_tar?: string,       // Termin tarihi
            iv_ref_no?: string,         // Referans No
            iv_daneforsat?: string,     // Danışman efor saat
            iv_danefordk?: string,      // Danışman efor dakika
            iv_ongrlneforsat?: string,  // Öngörülen efor saat
            iv_ongrlnefordk?: string,   // Öngörülen efor dakika
            it_danisman?: Array<{       // Danışman listesi
                danisman_no: string,
                is_deleted?: 'X' | ''
            }>,
            it_ekler?: Array<{          // Ekler
                ekname: string,
                ekdata: string
            }>
        },
        // IS_DATA_X - which fields are being updated (ZITSM_S_TICKET_UPDATE)
        fieldFlags?: {
            iv_konu?: boolean,
            iv_aciklama?: boolean,
            iv_tip?: boolean,
            iv_oncelik?: boolean,
            iv_musteri?: boolean,
            iv_sistem?: boolean,
            iv_cat2_id?: boolean,
            iv_cat1_id?: boolean, // Support Team
            iv_cagrined_id?: boolean,
            iv_etkullsay?: boolean,
            iv_etmustsay?: boolean,
            iv_basl_tar?: boolean,
            iv_term_tar?: boolean,
            iv_ref_no?: boolean,
            iv_daneforsat?: boolean,
            iv_danefordk?: boolean,
            iv_ongrlneforsat?: boolean,
            iv_ongrlnefordk?: boolean,
            it_danisman?: boolean,
            it_ekler?: boolean
        },
        updater?: { name: string, role: string }
    ) {
        // Entity: IncidentAndCRUpdateSet

        // Build IS_DATA_X from fieldFlags - convert boolean to 'X' or ''
        const dataX: Record<string, string> = {};
        if (fieldFlags) {
            Object.entries(fieldFlags).forEach(([key, value]) => {
                const sapKey = 'IsDataX' + this.toPascalCase(key.replace('iv_', '').replace('it_', ''));
                dataX[sapKey] = value ? 'X' : '';
            });
        }

        const payload: Record<string, unknown> = {
            IvObjectId: ticketId,
            ...(userStatus && { IvUserStatus: userStatus }),
            // IS_DATA fields
            ...(updates && {
                IsDataIvKonu: updates.iv_konu,
                IsDataIvAciklama: updates.iv_aciklama,
                IsDataIvTip: updates.iv_tip,
                IsDataIvOncelik: updates.iv_oncelik,
                IsDataIvMusteri: updates.iv_musteri,
                IsDataIvSistem: updates.iv_sistem,
                IsDataIvCat2Id: updates.iv_cat2_id,
                IsDataIvCat1Id: updates.iv_cat1_id, // New
                IsDataIvCagrinedId: updates.iv_cagrined_id,
                IsDataIvEtkullsay: updates.iv_etkullsay,
                IsDataIvEtmustsay: updates.iv_etmustsay,
                IsDataIvRefNo: updates.iv_ref_no,
                it_danisman: updates.it_danisman,
                IsDataItEkler: updates.it_ekler,
            }),
            // IS_DATA_X flags
            ...dataX,
            // Updater Info
            ...(updater && { IvUpdater: updater })
        };

        // Clean undefined values
        Object.keys(payload).forEach(key => {
            if (payload[key] === undefined) delete payload[key];
        });

        console.log('[SAP Update] Payload:', JSON.stringify(payload, null, 2));

        return this.callSapOData('IncidentAndCRUpdateSet', 'POST', payload);
    }

    private toPascalCase(str: string) {
        return str.replace(/(\w)(\w*)/g, (g0, g1, g2) => g1.toUpperCase() + g2.toLowerCase()).replace(/_/g, '');
    }

    // --- Mock Data Store (File System Persistence) ---
    // Note: No explicit internal store needed, we direct calls to MockDb adapter

    private getMockTickets(userId: string) {
        return MockDb.read();
    }

    // --- Mock Logic ---

    private mockTicketList(userId: string) {
        const tickets = this.getMockTickets(userId);
        return tickets.map(t => this.mapZitsmToApp(t));
    }

    private getMockPriorityText(key: string): string {
        const map: Record<string, string> = {
            '1': 'Çok Yüksek',
            '2': 'Yüksek',
            '3': 'Orta',
            '4': 'Düşük'
        };
        return map[key] || 'Bilinmiyor';
    }

    private getMockCategoryText(id: string): string {
        const map: Record<string, string> = {
            'CAT_FI': 'FI - Finans',
            'CAT_SD': 'SD - Satış/Dağıtım',
            'CAT_MM': 'MM - Malzeme Yönetimi',
            'CAT_PP': 'PP - Üretim Planlama',
            'CAT_HR': 'HR - İnsan Kaynakları',
            'CAT_ABAP': 'ABAP - Geliştirme',
            'CAT_BASIS': 'BASIS - Sistem'
        };
        return map[id] || id || 'Genel';
    }

    private getMockSupportTeamText(id: string): string {
        const map: Record<string, string> = {
            'ST_FI_GL': 'FI - Genel Muhasebe',
            'ST_FI_AR': 'FI - Alacak Hesapları',
            'ST_FI_AP': 'FI - Borç Hesapları',
            'ST_FI_AA': 'FI - Sabit Kıymetler',
            'ST_SD_SALES': 'SD - Satış',
            'ST_SD_SHIP': 'SD - Sevkiyat',
            'ST_SD_BILL': 'SD - Faturalama',
            'ST_MM_PUR': 'MM - Satınalma',
            'ST_MM_INV': 'MM - Envanter',
            'ST_PP_MRP': 'PP - MRP',
            'ST_PP_PROD': 'PP - Üretim',
            'ST_HR_PA': 'HR - Personel Yönetimi',
            'ST_HR_PY': 'HR - Bordro',
            'ST_ABAP_DEV': 'ABAP - Geliştirme',
            'ST_ABAP_INT': 'ABAP - Entegrasyon',
            'ST_BASIS_ADM': 'BASIS - Sistem Yönetimi',
            'ST_BASIS_SEC': 'BASIS - Güvenlik'
        };
        return map[id] || id || 'Genel';
    }

    private getMockCallReasonText(id: string): string {
        const map: Record<string, string> = {
            'TECHNICAL_ERROR': 'Teknik Hata',
            'CONFIG_ERROR': 'Konfigürasyon Hatası',
            'USER_ERROR': 'Kullanıcı Hatası',
            'NEW_REQUEST': 'Yeni İstek',
            'CHANGE_REQUEST': 'Değişiklik Talebi',
            'CONSULTATION': 'Danışmanlık',
            'ACCESS_REQUEST': 'Erişim Talebi',
            'TRAINING': 'Eğitim',
            'BUG_FIX': 'Hata Düzeltme',
            'L1_SUPPORT': 'L1 Destek',
            'L2_SUPPORT': 'L2 Destek',
            'L3_SUPPORT': 'L3 Destek'
        };
        return map[id] || id || '-';
    }

    private getMockStatusText(code: string): string {
        const map: Record<string, string> = {
            'E0001': 'Açık',
            'E0002': 'İşlemde',
            'E0003': 'Müşteri Aksiyonu',
            'E0004': 'Çözüldü',
            'E0005': 'Kapatıldı',
            'ASSIGN_TO': 'Atandı'
        };
        return map[code] || code || 'Bilinmiyor';
    }

    private mockSapCall(fn: string, params: any): any {
        console.log(`[SAP Mock] Calling ${fn}`, params);

        if (fn.includes('ItsmLoginSet')) return { d: { PartnerType: 'Consultant' } }; // Mock user role

        if (fn === 'IncidentAndCRCreateSet') {
            const newTicketId = '800000' + Math.floor(Math.random() * 10000).toString();

            // Create full mock ticket from params
            const newMockTicket = {
                belge_no: newTicketId,
                konu: params.IvKonu,
                aciklama: params.IvAciklama,
                posting_date: `/Date(${Date.now()})/`,
                created_by: params.IvCreator || 'MOCK_USER',
                changed_at: `/Date(${Date.now()})/`,
                tip: params.IvTip, // 01 or 02
                tip_text: params.IvTip === '01' ? 'Incident' : 'Change Request',
                user_status: 'E0001',
                user_status_text: 'Açık',
                oncelik: params.IvOncelik,
                oncelik_text: this.getMockPriorityText(params.IvOncelik),
                // Advanced SLA Initialization
                sla: (() => {
                    const now = new Date();
                    const priority = params.IvOncelik || '3';
                    const type = params.IvTip === '01' ? '01' : '02'; // INCIDENT vs CR
                    const calendar = getCalendarForTicketType(type);
                    const targets = getSlaTargets(priority);

                    return {
                        createdAt: now.toISOString(),
                        responseTargetDate: addBusinessMinutes(now, targets.response, calendar).toISOString(),
                        resolutionTargetDate: addBusinessMinutes(now, targets.resolution, calendar).toISOString(),
                        timeWaitingOnCustomer: 0,
                        timeWaitingOnSupport: 0,
                        lastStatusChange: now.toISOString(),
                        calendarId: calendar,
                    } as TicketSLA;
                })(),
                cat2_id: params.IvCat2Id,
                cat2_text: this.getMockCategoryText(params.IvCat2Id),
                cat1_id: params.IvCat1Id,   // Support Team
                cat1_text: this.getMockSupportTeamText(params.IvCat1Id),
                cagndn_id: params.IvCagrinedId,
                cagndn_text: this.getMockCallReasonText(params.IvCagrinedId),
                sistem: params.IvSistem,
                musteri: params.IvMusteri || '0000000181', // Default or from param
                musteri_text: 'BTC Bilişim',
                danisman: '0000000182',
                danisman_text: 'Mehmet Danışman',
                etkullsay: params.IvEtkullsay,
                etkullsay_text: params.IvEtkullsay,
                etmustsay: params.IvEtmustsay,
                etmustsay_text: params.IvEtmustsay,
                NavTDanisman: { results: [] },
                NavTEkler: { results: [] },
                history: [{
                    id: `hist-${Date.now()}`,
                    action: 'CREATED',
                    description: `${params.IvTip === '01' ? 'Incident' : 'Change Request'} belgesi oluşturuldu`,
                    user: params.IvCreator || 'Sistem',
                    role: params.IvCreatorRole || 'SYSTEM',
                    timestamp: new Date().toISOString()
                }]
            };

            // Add attachments to mock if any
            if (params.ItEkler && Array.isArray(params.ItEkler)) {
                newMockTicket.NavTEkler.results = params.ItEkler.map((ek: any) => ({
                    belge_no: newTicketId,
                    ekname: ek.ekname,
                    ekdata: ek.ekdata
                }));
            }

            // PUSH TO MOCK DB
            MockDb.addTicket(newMockTicket);

            return {
                d: {
                    EvObjectId: newTicketId,
                    EvSuccess: 'S',
                    EtReturn: {
                        results: []
                    }
                }
            };
        }

        if (fn.includes('IncidentAndCRGetSet')) {
            // Mock single read or list
            if (fn.includes('$filter=false')) {
                const tickets = this.getMockTickets('mockUser');
                return {
                    d: {
                        results: [
                            {
                                NavTFields: {
                                    results: tickets
                                }
                            }
                        ]
                    }
                };
            }
            // Single ticket read
            const tickets = this.getMockTickets('mockUser');
            // Extract ID from call, e.g. IncidentAndCRGetSet('8000001234')
            const idMatch = fn.match(/\('(\d+)'\)/);
            const id = idMatch ? idMatch[1] : null;
            const ticket = id ? tickets.find(t => t.belge_no === id) : tickets[0];

            return {
                d: ticket || tickets[0]
            };
        }

        if (fn === 'IncidentAndCRUpdateSet') {
            const updates: any = {};
            // 1. Fetch Current Ticket
            const currentTicket = MockDb.read().find((t: any) => t.belge_no === params.IvObjectId);
            if (!currentTicket) return { d: { EvSuccess: 'E', Message: 'Ticket not found' } };

            // 2. Extract Updater Info
            const updaterName = params.IvUpdater?.name || 'Sistem';
            const updaterRole = params.IvUpdater?.role || 'SYSTEM';
            const historyEntries: any[] = currentTicket.history || [];
            const now = new Date();
            const timestamp = now.toISOString();

            // 3. Status Update
            if (params.IvUserStatus) {
                updates.user_status = params.IvUserStatus;
                updates.user_status_text = this.mapStatus(params.IvUserStatus);

                if (params.IvUserStatus !== currentTicket.user_status) {
                    historyEntries.push({
                        id: `hist-${Date.now()}-status`,
                        action: 'STATUS_CHANGE',
                        description: `Durum değiştirildi: ${this.getMockStatusText(currentTicket.user_status)} → ${this.getMockStatusText(params.IvUserStatus)}`,
                        user: updaterName,
                        role: updaterRole,
                        timestamp
                    });
                }
            }

            // 4. SLA Update Logic
            if (currentTicket.sla) {
                const sla = { ...currentTicket.sla } as TicketSLA;
                const lastChange = new Date(sla.lastStatusChange);
                const currentStatus = currentTicket.user_status;
                const nextStatus = params.IvUserStatus || currentStatus;

                // Calculate time spent
                const minutesSpent = calculateBusinessDuration(lastChange, now, sla.calendarId);

                // Add to bucket
                if (SLA_STATUS_BUCKETS.SUPPORT.includes(currentStatus)) {
                    sla.timeWaitingOnSupport += minutesSpent;
                } else if (SLA_STATUS_BUCKETS.CUSTOMER.includes(currentStatus)) {
                    sla.timeWaitingOnCustomer += minutesSpent;
                }

                // Update Last Change
                sla.lastStatusChange = now.toISOString();

                // Milestones
                if (nextStatus === 'E0002' && !sla.firstResponseAt) sla.firstResponseAt = now.toISOString();
                if (nextStatus === 'E0004' && !sla.resolutionProposedAt) sla.resolutionProposedAt = now.toISOString();
                if (nextStatus === 'E0005' && !sla.closedAt) sla.closedAt = now.toISOString();

                updates.sla = sla;
            }

            // 5. Text & Field Updates
            if (params.IsDataIvKonu) updates.konu = params.IsDataIvKonu;
            if (params.IsDataIvAciklama) updates.aciklama = params.IsDataIvAciklama;

            if (params.IsDataIvOncelik) {
                updates.oncelik = params.IsDataIvOncelik;
                updates.oncelik_text = this.getMockPriorityText(params.IsDataIvOncelik);
            }

            if (params.IsDataIvCat2Id) {
                updates.cat2_id = params.IsDataIvCat2Id;
                updates.cat2_text = this.getMockCategoryText(params.IsDataIvCat2Id);
                if (params.IsDataIvCat2Id !== currentTicket.cat2_id) {
                    historyEntries.push({
                        id: `hist-${Date.now()}-cat`,
                        action: 'FIELD_UPDATE',
                        description: `Kategori güncellendi: ${this.getMockCategoryText(params.IsDataIvCat2Id)}`,
                        user: updaterName,
                        role: updaterRole,
                        timestamp
                    });
                }
            }

            if (params.IsDataIvCat1Id) {
                updates.cat1_id = params.IsDataIvCat1Id;
                updates.cat1_text = this.getMockSupportTeamText(params.IsDataIvCat1Id);
                if (params.IsDataIvCat1Id !== currentTicket.cat1_id) {
                    historyEntries.push({
                        id: `hist-${Date.now()}-team`,
                        action: 'FIELD_UPDATE',
                        description: `Destek ekibi güncellendi: ${this.getMockSupportTeamText(params.IsDataIvCat1Id)}`,
                        user: updaterName,
                        role: updaterRole,
                        timestamp
                    });
                }
            }

            if (params.IsDataIvSistem) updates.sistem = params.IsDataIvSistem;
            if (params.IsDataIvEtkullsay) updates.etkullsay = params.IsDataIvEtkullsay;
            if (params.IsDataIvEtmustsay) updates.etmustsay = params.IsDataIvEtmustsay;
            if (params.IsDataIvRefNo) updates.ref_no = params.IsDataIvRefNo;

            // 6. Assignments
            console.log('[SAP Mock Update] it_danisman payload:', JSON.stringify(params.it_danisman));
            if (params.it_danisman && Array.isArray(params.it_danisman)) {
                const existingAssignments = currentTicket.NavTDanisman?.results || [];
                const newAssignments = [...existingAssignments];

                params.it_danisman.forEach((newAssign: any) => {
                    if (newAssign.is_deleted === 'X') {
                        const index = newAssignments.findIndex((a: any) => a.danisman_no === newAssign.danisman_no);
                        if (index !== -1) {
                            const removed = newAssignments.splice(index, 1)[0];
                            historyEntries.push({
                                id: `hist-${Date.now()}-del-${newAssign.danisman_no}`,
                                action: 'ASSIGNMENT_REMOVED',
                                description: `Atama kaldırıldı: ${removed.PartnerName || newAssign.danisman_no}`,
                                user: updaterName,
                                role: updaterRole,
                                timestamp
                            });
                        }
                    } else {
                        const exists = newAssignments.find((a: any) => a.danisman_no === newAssign.danisman_no);
                        if (!exists) {
                            newAssignments.push({
                                danisman_no: newAssign.danisman_no,
                                PartnerName: newAssign.partner_name || 'Atanan Danışman',
                                partn_role: 'ZM01',
                                efor_saat: '0',
                                efor_dakika: '0'
                            });

                            // Check for auto status update
                            if (currentTicket.user_status !== 'ASSIGN_TO' && updates.user_status !== 'ASSIGN_TO') {
                                updates.user_status = 'ASSIGN_TO';
                                updates.user_status_text = 'Atandı';
                                historyEntries.push({
                                    id: `hist-${Date.now()}-status-auto`,
                                    action: 'STATUS_CHANGE',
                                    description: `Durum değiştirildi: ${this.getMockStatusText(currentTicket.user_status)} → Atandı`,
                                    user: updaterName, // Attribution to the assigner
                                    role: updaterRole,
                                    timestamp
                                });
                            }

                            historyEntries.push({
                                id: `hist-${Date.now()}-add-${newAssign.danisman_no}`,
                                action: 'ASSIGNMENT_ADDED',
                                description: `Danışman atandı: ${newAssign.partner_name || newAssign.danisman_no}`,
                                user: updaterName,
                                role: updaterRole,
                                timestamp
                            });
                        }
                    }
                });
                updates.NavTDanisman = { results: newAssignments };
            }

            updates.history = historyEntries;
            MockDb.updateTicket(params.IvObjectId, updates);
            return { d: { Message: 'Updated successfully', EvSuccess: 'S' } };
        }

        return {};
    }

    // --- Master Data ---

    async getDropdowns() {
        if (this.isMock) {
            return {
                priorities: [
                    { key: '1', text: 'Çok Yüksek' },
                    { key: '2', text: 'Yüksek' },
                    { key: '3', text: 'Orta' },
                    { key: '4', text: 'Düşük' }
                ],
                callReasonsIncident: [
                    { key: 'PROBLEM', text: 'Problem' },
                    { key: 'REQUEST', text: 'Request' },
                    { key: 'USER_ERROR', text: 'Kullanıcı Hatası' },
                    { key: 'APP_ERROR_OSS', text: 'Uygulama Hatası (OSS)' },
                    { key: 'CONFIG_ERROR', text: 'Uyarlama Hatası' },
                    { key: 'DEV_ERROR', text: 'Geliştirme Hatası' },
                    { key: 'L1_SUPPORT', text: '1. Seviye Destek' },
                    { key: 'NEW_REQUEST', text: 'Yeni İstek' },
                    { key: 'SYS_SW_ERROR', text: 'Sistem/Yazılım Hatası' }
                ],
                callReasonsCR: [
                    { key: 'STANDARD_CHANGE', text: 'Standart Change' },
                    { key: 'EMERGENCY_CHANGE', text: 'Emergency Change' },
                    { key: 'NORMAL_CHANGE', text: 'Normal Change' },
                    { key: 'MAJOR_CHANGE', text: 'Major Change' }
                ],
                ticketTypes: [
                    { key: 'ZINC', text: 'Arıza (Incident)' },
                    { key: 'ZCR', text: 'Değişiklik (CR)' }
                ],
                systems: [
                    { key: 'PRD', text: 'Production (PRD)' },
                    { key: 'QAS', text: 'Quality (QAS)' },
                    { key: 'DEV', text: 'Development (DEV)' },
                    { key: 'EHD', text: 'EHP Development (EHD)' }
                ],
                impactedUserCounts: [
                    { key: 'SINGLE', text: 'Tek' },
                    { key: 'FEW', text: 'Birkaç' },
                    { key: 'DEPT', text: 'Departman' },
                    { key: 'ALL', text: 'Tüm' }
                ],
                impactedCustomerCounts: [
                    { key: 'SINGLE', text: 'Tek' },
                    { key: 'FEW', text: 'Birkaç' },
                    { key: 'ALL', text: 'Tüm' }
                ]
            };
        }

        const result = await this.callSapOData('TicketDropdownFieldsSet', 'GET');
        return this.mapDropdowns(result.d?.results || []);
    }

    async getCategories() {
        if (this.isMock) {
            return {
                categories: [
                    { id: 'CAT_FI', name: 'FI - Finans', icon: '💰' },
                    { id: 'CAT_SD', name: 'SD - Satış/Dağıtım', icon: '📦' },
                    { id: 'CAT_MM', name: 'MM - Malzeme Yönetimi', icon: '📋' },
                    { id: 'CAT_PP', name: 'PP - Üretim Planlama', icon: '🏭' },
                    { id: 'CAT_HR', name: 'HR - İnsan Kaynakları', icon: '👥' },
                    { id: 'CAT_ABAP', name: 'ABAP - Geliştirme', icon: '💻' },
                    { id: 'CAT_BASIS', name: 'BASIS - Sistem', icon: '🔧' }
                ],
                supportTeams: [
                    { id: 'ST_FI_GL', name: 'FI - Genel Muhasebe', categoryId: 'CAT_FI' },
                    { id: 'ST_FI_AR', name: 'FI - Alacak Hesapları', categoryId: 'CAT_FI' },
                    { id: 'ST_FI_AP', name: 'FI - Borç Hesapları', categoryId: 'CAT_FI' },
                    { id: 'ST_FI_AA', name: 'FI - Sabit Kıymetler', categoryId: 'CAT_FI' },
                    { id: 'ST_SD_SALES', name: 'SD - Satış', categoryId: 'CAT_SD' },
                    { id: 'ST_SD_SHIP', name: 'SD - Sevkiyat', categoryId: 'CAT_SD' },
                    { id: 'ST_SD_BILL', name: 'SD - Faturalama', categoryId: 'CAT_SD' },
                    { id: 'ST_MM_PUR', name: 'MM - Satınalma', categoryId: 'CAT_MM' },
                    { id: 'ST_MM_INV', name: 'MM - Envanter', categoryId: 'CAT_MM' },
                    { id: 'ST_PP_MRP', name: 'PP - MRP', categoryId: 'CAT_PP' },
                    { id: 'ST_PP_PROD', name: 'PP - Üretim', categoryId: 'CAT_PP' },
                    { id: 'ST_HR_PA', name: 'HR - Personel Yönetimi', categoryId: 'CAT_HR' },
                    { id: 'ST_HR_PY', name: 'HR - Bordro', categoryId: 'CAT_HR' },
                    { id: 'ST_ABAP_DEV', name: 'ABAP - Geliştirme', categoryId: 'CAT_ABAP' },
                    { id: 'ST_ABAP_INT', name: 'ABAP - Entegrasyon', categoryId: 'CAT_ABAP' },
                    { id: 'ST_BASIS_ADM', name: 'BASIS - Sistem Yönetimi', categoryId: 'CAT_BASIS' },
                    { id: 'ST_BASIS_SEC', name: 'BASIS - Güvenlik', categoryId: 'CAT_BASIS' }
                ]
            };
        }

        const result = await this.callSapOData('TicketCategoryFieldsHeaderSet?$expand=ToItems', 'GET');
        return this.mapCategoryHierarchy(result.d?.results || []);
    }

    private mapCategoryHierarchy(data: any[]) {
        const categories: any[] = [];
        const supportTeams: any[] = [];

        data.forEach((cat: any) => {
            categories.push({
                id: cat.CatId,
                name: cat.CatDesc,
                icon: '📁'
            });

            (cat.ToItems?.results || []).forEach((item: any) => {
                supportTeams.push({
                    id: item.ItemId,
                    name: item.ItemDesc,
                    categoryId: cat.CatId
                });
            });
        });

        return { categories, supportTeams };
    }

    private mapDropdowns(data: any[]) {
        return {
            priorities: data.filter(i => i.Field === 'PRIORITY').map(i => ({ key: i.Key, text: i.Value })),
            callReasonsIncident: data.filter(i => i.Field === 'REASON_INCIDENT').map(i => ({ key: i.Key, text: i.Value })),
            callReasonsCR: data.filter(i => i.Field === 'REASON_CR').map(i => ({ key: i.Key, text: i.Value })),
            ticketTypes: data.filter(i => i.Field === 'PROCESS_TYPE').map(i => ({ key: i.Key, text: i.Value })),
            systems: data.filter(i => i.Field === 'SYSTEM').map(i => ({ key: i.Key, text: i.Value })),
            impactedUserCounts: data.filter(i => i.Field === 'IMPACT_USER').map(i => ({ key: i.Key, text: i.Value })),
            impactedCustomerCounts: data.filter(i => i.Field === 'IMPACT_CUSTOMER').map(i => ({ key: i.Key, text: i.Value }))
        };
    }

    // --- Mappers ---

    private mapZitsmToApp(data: any): SapTicket {
        const ticketId = data.belge_no || data.ObjectId || data.OBJECT_ID;

        const assignments = (data.NavTDanisman?.results || []).map((d: any) => ({
            id: d.danisman_no, // Use danisman_no as ID for assignment logic
            assignee: {
                id: d.danisman_no,
                name: d.PartnerName || 'Danışman',
                role: 'CONSULTANT', // Mock role
                avatar: undefined,
                level: 3 // Mock level
            },
            status: 'ASSIGN_TO',
            category: {
                id: data.cat2_id || 'CAT_DEFAULT',
                name: data.cat2_text || this.getMockCategoryText(data.cat2_id) || 'Genel',
                icon: '📋',
                color: '#6b7280'
            },
            supportTeam: {
                id: data.cat1_id,
                name: data.cat1_text || this.getMockSupportTeamText(data.cat1_id)
            },
            effortHours: parseInt(d.efor_saat || d.EforSaat || '0'),
            effortMinutes: parseInt(d.efor_dakika || d.EforDakika || '0'),
            pointsAwarded: 0,
            assignedAt: new Date().toISOString()
        }));

        // Virtual Assignment for Support Team (Initial Assignment)
        // Only show if there are NO active assignments
        if (data.cat1_id && assignments.length === 0) {
            const teamAssignment = {
                id: `team-${data.cat1_id}`,
                assignee: {
                    id: 'team',
                    name: 'Atanmayı Bekliyor',
                    role: 'TEAM', // Special role for UI rendering
                    avatar: undefined,
                    level: 0
                },
                status: 'PENDING',
                category: {
                    id: data.cat2_id,
                    name: data.cat2_text,
                    icon: 'bn',
                    color: '#6b7280'
                },
                supportTeam: {
                    id: data.cat1_id,
                    name: data.cat1_text
                },
                assignedAt: data.created_at || new Date().toISOString()
            };
            // Prepend strictly
            assignments.unshift(teamAssignment);
        }

        const comments = (data.NavTEkler?.results || []).map((e: any, index: number) => ({
            id: `comm-${ticketId}-${index}`,
            content: e.ekname || e.LongText || e.Filename || 'Ek dosya',
            attachmentData: e.ekdata,
            isInternal: false,
            createdAt: this.parseSapDate(e.CrDate || e.posting_date) || new Date().toISOString(),
            author: {
                id: 'system',
                name: e.created_by || e.Creator || 'Sistem',
                role: 'SYSTEM'
            }
        }));

        const tip = data.tip || data.ProcessType;
        const isIncident = tip === '01' || tip === 'ZINC';

        // Check for 'ASSIGN_TO' status in active assignments
        const hasAssignTo = assignments.some((d: any) => d.status === 'ASSIGN_TO');

        let effectiveStatus = {
            id: data.user_status || data.Status || data.STATUS,
            code: data.user_status || data.Status || data.STATUS,
            name: data.user_status_text || this.mapStatus(data.user_status || data.Status || data.STATUS),
            color: this.getStatusColor(data.user_status || data.Status || data.STATUS)
        };

        if (hasAssignTo) {
            effectiveStatus = {
                id: 'ASSIGN_TO',
                code: 'ASSIGN_TO',
                name: 'Atandı',
                color: '#6b7280' // Gray/Blueish
            };
        }

        return {
            id: ticketId,
            ticketNumber: ticketId,
            title: data.konu || data.Description || data.DESCRIPTION || '(Başlık yok)',
            description: data.aciklama || data.LongText || data.DESCRIPTION || '',
            sla: data.sla, // Pass through the SLA object from MockDB
            status: effectiveStatus,
            priority: {
                id: data.oncelik || data.Priority || data.PRIORITY,
                name: data.oncelik_text || this.mapPriority(data.oncelik || data.Priority || data.PRIORITY),
                color: this.getPriorityColor(data.oncelik || data.Priority || data.PRIORITY)
            },
            ticketType: {
                id: tip || 'ZINC',
                name: data.tip_text || (isIncident ? 'Incident' : 'Change Request'),
                icon: isIncident ? '🔥' : '📝',
                color: isIncident ? '#ef4444' : '#3b82f6'
            },
            category: {
                id: data.cat2_id || data.CatId || 'CAT01',
                name: data.cat2_text || this.getMockCategoryText(data.cat2_id || data.CatId),
                icon: '📁'
            },
            createdAt: this.parseSapDate(data.posting_date || data.PostingDate) || new Date(),
            creator: {
                name: data.created_by || data.Reporter || 'SAP Kullanıcı',
                avatar: undefined
            },
            customer: data.musteri_text ? {
                id: data.musteri,
                name: data.musteri_text
            } : undefined,
            callReason: {
                id: data.cagndn_id,
                name: data.cagndn_text || this.getMockCallReasonText(data.cagndn_id)
            },
            supportTeam: {
                id: data.cat1_id,
                name: data.cat1_text || this.getMockSupportTeamText(data.cat1_id)
            },
            assignments: assignments,
            comments: comments,
            history: data.history || [],
            impactUser: data.etkullsay || data.Etkullsay,
            impactCustomer: data.etmustsay || data.Etmustsay,
            refNo: data.ref_no || data.RefNo,
            system: data.sistem || data.System
        } as any;
    }

    private parseSapDate(sapDate: string | null | undefined): Date | null {
        if (!sapDate) return null;
        if (typeof sapDate === 'string' && sapDate.includes('/Date(')) {
            const timestamp = parseInt(sapDate.replace(/\/Date\((-?\d+)\)\//, '$1'));
            return !isNaN(timestamp) ? new Date(timestamp) : null;
        }
        return new Date(sapDate);
    }

    private mapStatus(status: string) {
        const map: Record<string, string> = {
            'E0001': 'Açık',
            'E0002': 'İşlemde',
            'E0003': 'Müşteri Onayı',
            'E0004': 'Çözüldü',
            'E0005': 'Kapalı'
        };
        return map[status] || status;
    }

    private getStatusColor(status: string) {
        const colors: Record<string, string> = {
            'E0001': '#3b82f6', // Blue
            'E0002': '#f59e0b', // Orange
            'E0003': '#8b5cf6', // Purple
            'E0004': '#10b981', // Green
            'E0005': '#6b7280'  // Gray
        };
        return colors[status] || '#6b7280';
    }

    private getPriorityColor(prio: string) {
        const colors: Record<string, string> = {
            '1': '#ef4444',
            '3': '#f97316',
            '5': '#eab308',
            '9': '#3b82f6'
        };
        return colors[prio] || '#6b7280';
    }

    private mapPriority(prio: string) {
        const map: Record<string, string> = { '1': 'Çok Yüksek', '3': 'Yüksek', '5': 'Orta', '9': 'Düşük' };
        return map[prio] || 'Orta';
    }

    private mapCategory(catId: string) {
        const map: Record<string, string> = {
            'CAT01': 'Yazılım',
            'CAT02': 'Donanım',
            'CAT03': 'Ağ/Network',
            'CAT04': 'SAP Modül'
        };
        return map[catId] || 'Genel';
    }
}

export const sapService = new SapServiceAdapter();
