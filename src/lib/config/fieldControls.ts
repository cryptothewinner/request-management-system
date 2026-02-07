// Field Control Configuration
// Manages field visibility based on user role and ticket type
// No ABAP dependency - fully managed in frontend

export type FieldVisibility = 'hidden' | 'readonly' | 'editable' | 'required';

export type UserRole = 'CUSTOMER' | 'SERVICE_DESK' | 'CONSULTANT' | 'CSM' | 'FREELANCE';
export type TicketType = 'ZINC' | 'ZCR'; // Incident / Change Request
export type FormMode = 'CREATE' | 'UPDATE' | 'VIEW';

interface FieldControl {
    field: string;
    visibility: FieldVisibility;
}

interface FieldControlRule {
    role: UserRole;
    ticketType?: TicketType; // Optional - applies to both if not specified
    mode: FormMode;
    fields: FieldControl[];
}

// Field Control Rules based on BTC_ITSM_KT001_v3 specifications
export const fieldControlRules: FieldControlRule[] = [
    // =========================================
    // CUSTOMER (Müşteri) - CREATE Mode
    // =========================================
    {
        role: 'CUSTOMER',
        mode: 'CREATE',
        fields: [
            // Visible and Required
            { field: 'ticketTypeId', visibility: 'required' },
            { field: 'title', visibility: 'required' },
            { field: 'description', visibility: 'required' },
            { field: 'systemId', visibility: 'required' },
            // Visible and Editable
            { field: 'priorityId', visibility: 'editable' },
            { field: 'categoryId', visibility: 'editable' },
            { field: 'supportTeamId', visibility: 'editable' },
            { field: 'callReasonId', visibility: 'editable' },
            { field: 'impactedUserCount', visibility: 'editable' },
            { field: 'impactedCustomerCount', visibility: 'editable' },
            { field: 'externalReference', visibility: 'editable' },
            { field: 'attachments', visibility: 'editable' },
            // Hidden for Customer
            { field: 'contactTypeId', visibility: 'hidden' }, // Muhatap Tipi - hidden per spec
            { field: 'assigneeId', visibility: 'hidden' },    // Danışman seçemez
            { field: 'effortHours', visibility: 'hidden' },
            { field: 'effortMinutes', visibility: 'hidden' },
        ]
    },
    {
        role: 'CUSTOMER',
        mode: 'UPDATE',
        fields: [
            // Read-only in update
            { field: 'ticketTypeId', visibility: 'readonly' },
            { field: 'title', visibility: 'readonly' },
            { field: 'systemId', visibility: 'readonly' },
            // Editable
            { field: 'description', visibility: 'editable' },
            { field: 'attachments', visibility: 'editable' },
            // Hidden
            { field: 'contactTypeId', visibility: 'hidden' },
            { field: 'assigneeId', visibility: 'hidden' },
            { field: 'effortHours', visibility: 'hidden' },
            { field: 'effortMinutes', visibility: 'hidden' },
        ]
    },
    {
        role: 'CUSTOMER',
        mode: 'VIEW',
        fields: [
            // All readonly
            { field: 'ticketTypeId', visibility: 'readonly' },
            { field: 'title', visibility: 'readonly' },
            { field: 'description', visibility: 'readonly' },
            { field: 'systemId', visibility: 'readonly' },
            { field: 'priorityId', visibility: 'readonly' },
            { field: 'categoryId', visibility: 'readonly' },
            { field: 'supportTeamId', visibility: 'readonly' },
            { field: 'callReasonId', visibility: 'readonly' },
            // Hidden
            { field: 'contactTypeId', visibility: 'hidden' },
            { field: 'effortHours', visibility: 'hidden' },
            { field: 'effortMinutes', visibility: 'hidden' },
        ]
    },

    // =========================================
    // SERVICE_DESK (Servis Masası) - All Modes
    // =========================================
    {
        role: 'SERVICE_DESK',
        mode: 'CREATE',
        fields: [
            // All fields visible and editable
            { field: 'ticketTypeId', visibility: 'required' },
            { field: 'title', visibility: 'required' },
            { field: 'description', visibility: 'required' },
            { field: 'systemId', visibility: 'required' },
            { field: 'priorityId', visibility: 'editable' },
            { field: 'categoryId', visibility: 'required' },
            { field: 'supportTeamId', visibility: 'required' },
            { field: 'callReasonId', visibility: 'required' },
            { field: 'contactTypeId', visibility: 'editable' },
            { field: 'assigneeId', visibility: 'editable' },
            { field: 'impactedUserCount', visibility: 'editable' },
            { field: 'impactedCustomerCount', visibility: 'editable' },
            { field: 'externalReference', visibility: 'editable' },
            { field: 'attachments', visibility: 'editable' },
        ]
    },
    {
        role: 'SERVICE_DESK',
        mode: 'UPDATE',
        fields: [
            // Most fields editable
            { field: 'ticketTypeId', visibility: 'readonly' },
            { field: 'title', visibility: 'editable' },
            { field: 'description', visibility: 'editable' },
            { field: 'systemId', visibility: 'editable' },
            { field: 'priorityId', visibility: 'editable' },
            { field: 'categoryId', visibility: 'required' },
            { field: 'supportTeamId', visibility: 'required' },
            { field: 'callReasonId', visibility: 'required' },
            { field: 'assigneeId', visibility: 'required' }, // Danışman ataması zorunlu
            { field: 'statusId', visibility: 'editable' },
            { field: 'attachments', visibility: 'editable' },
        ]
    },

    // =========================================
    // CONSULTANT (Danışman) - UPDATE/VIEW
    // =========================================
    {
        role: 'CONSULTANT',
        mode: 'UPDATE',
        fields: [
            // Readonly header info
            { field: 'ticketTypeId', visibility: 'readonly' },
            { field: 'title', visibility: 'readonly' },
            { field: 'description', visibility: 'readonly' },
            { field: 'systemId', visibility: 'readonly' },
            { field: 'priorityId', visibility: 'readonly' },
            { field: 'categoryId', visibility: 'readonly' },
            // Editable for consultant
            { field: 'statusId', visibility: 'editable' },
            { field: 'effortHours', visibility: 'required' },
            { field: 'effortMinutes', visibility: 'required' },
            { field: 'effortDescription', visibility: 'required' }, // Min 50 karakter
            { field: 'attachments', visibility: 'editable' },
            // Hidden
            { field: 'assigneeId', visibility: 'hidden' }, // Kendi ticketlarını görür zaten
        ]
    },

    // =========================================
    // CSM - CR Efor Yönetimi
    // =========================================
    {
        role: 'CSM',
        ticketType: 'ZCR',
        mode: 'UPDATE',
        fields: [
            // Readonly base info
            { field: 'ticketTypeId', visibility: 'readonly' },
            { field: 'title', visibility: 'readonly' },
            { field: 'description', visibility: 'readonly' },
            // Editable for CSM
            { field: 'priorityId', visibility: 'editable' },
            { field: 'customerEffort', visibility: 'editable' }, // Müşteriye gönderilecek efor
            { field: 'statusId', visibility: 'editable' },
            { field: 'effortLogs', visibility: 'editable' }, // Düzenleyebilir/silebilir
        ]
    },

    // =========================================
    // FREELANCE - Limited View
    // =========================================
    {
        role: 'FREELANCE',
        mode: 'UPDATE',
        fields: [
            // Readonly - only see assigned tickets
            { field: 'ticketTypeId', visibility: 'readonly' },
            { field: 'title', visibility: 'readonly' },
            { field: 'description', visibility: 'readonly' },
            // Editable
            { field: 'statusId', visibility: 'editable' },
            { field: 'effortHours', visibility: 'required' },
            { field: 'effortMinutes', visibility: 'required' },
            { field: 'effortDescription', visibility: 'required' },
            { field: 'attachments', visibility: 'editable' },
            // Hidden - everything else
            { field: 'assigneeId', visibility: 'hidden' },
            { field: 'contactTypeId', visibility: 'hidden' },
        ]
    },
];

/**
 * Get field visibility for a specific context
 */
export function getFieldVisibility(
    field: string,
    role: UserRole,
    mode: FormMode,
    ticketType?: TicketType
): FieldVisibility {
    // Find matching rule (most specific first)
    let rule = fieldControlRules.find(r =>
        r.role === role &&
        r.mode === mode &&
        r.ticketType === ticketType
    );

    // Fallback to rule without ticketType
    if (!rule) {
        rule = fieldControlRules.find(r =>
            r.role === role &&
            r.mode === mode &&
            !r.ticketType
        );
    }

    if (!rule) {
        return 'hidden'; // Default to hidden if no rule found
    }

    const fieldControl = rule.fields.find(f => f.field === field);
    return fieldControl?.visibility || 'hidden';
}

/**
 * Check if field should be visible
 */
export function isFieldVisible(
    field: string,
    role: UserRole,
    mode: FormMode,
    ticketType?: TicketType
): boolean {
    const visibility = getFieldVisibility(field, role, mode, ticketType);
    return visibility !== 'hidden';
}

/**
 * Check if field is editable
 */
export function isFieldEditable(
    field: string,
    role: UserRole,
    mode: FormMode,
    ticketType?: TicketType
): boolean {
    const visibility = getFieldVisibility(field, role, mode, ticketType);
    return visibility === 'editable' || visibility === 'required';
}

/**
 * Check if field is required
 */
export function isFieldRequired(
    field: string,
    role: UserRole,
    mode: FormMode,
    ticketType?: TicketType
): boolean {
    const visibility = getFieldVisibility(field, role, mode, ticketType);
    return visibility === 'required';
}

/**
 * Get all field controls for a context
 */
export function getFieldControls(
    role: UserRole,
    mode: FormMode,
    ticketType?: TicketType
): Map<string, FieldVisibility> {
    const controls = new Map<string, FieldVisibility>();

    // Find matching rule
    let rule = fieldControlRules.find(r =>
        r.role === role &&
        r.mode === mode &&
        r.ticketType === ticketType
    );

    if (!rule) {
        rule = fieldControlRules.find(r =>
            r.role === role &&
            r.mode === mode &&
            !r.ticketType
        );
    }

    if (rule) {
        rule.fields.forEach(f => {
            controls.set(f.field, f.visibility);
        });
    }

    return controls;
}
