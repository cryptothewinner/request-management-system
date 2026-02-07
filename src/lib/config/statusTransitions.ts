
export const STATUS_TRANSITIONS: Record<string, string[]> = {
    // E0001: Açık
    // E0002: İşlemde
    // E0003: Müşteri Onayı
    // E0004: Çözüldü
    // E0005: Kapalı
    // E0006: İptal

    'E0001': ['E0002', 'E0005', 'E0006'],
    'E0002': ['E0003', 'E0004', 'E0005'],
    'E0003': ['E0002', 'E0004'],
    'E0004': ['E0005', 'E0002'],
    'E0005': [],
    'E0006': [],
    'ASSIGN_TO': ['E0002', 'E0005', 'E0006']
};

export const ROLE_PERMISSIONS = {
    'CUSTOMER': {
        canEditStatus: false,
        canEditTicket: false, // Generally customers don't edit details, only add comments
    },
    'CONSULTANT': {
        canEditStatus: true,
        canEditTicket: true,
    },
    'SERVICE_DESK': {
        canEditStatus: true,
        canEditTicket: true,
    },
    'ADMIN': {
        canEditStatus: true,
        canEditTicket: true,
    }
};
