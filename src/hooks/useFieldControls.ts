import { useMemo } from 'react';
import {
    getFieldVisibility,
    isFieldVisible,
    isFieldEditable,
    isFieldRequired,
    getFieldControls,
    type UserRole,
    type FormMode,
    type TicketType,
    type FieldVisibility
} from '@/lib/config/fieldControls';

interface UseFieldControlsOptions {
    role: UserRole;
    mode: FormMode;
    ticketType?: TicketType;
}

interface FieldControlResult {
    visibility: FieldVisibility;
    isVisible: boolean;
    isEditable: boolean;
    isRequired: boolean;
    isDisabled: boolean;
}

/**
 * React hook for field controls
 * Usage: const { getField } = useFieldControls({ role: 'CUSTOMER', mode: 'CREATE' });
 *        const titleControl = getField('title');
 *        if (titleControl.isVisible) { ... }
 */
export function useFieldControls({ role, mode, ticketType }: UseFieldControlsOptions) {

    const controls = useMemo(() => {
        return getFieldControls(role, mode, ticketType);
    }, [role, mode, ticketType]);

    const getField = (field: string): FieldControlResult => {
        const visibility = getFieldVisibility(field, role, mode, ticketType);
        return {
            visibility,
            isVisible: visibility !== 'hidden',
            isEditable: visibility === 'editable' || visibility === 'required',
            isRequired: visibility === 'required',
            isDisabled: visibility === 'readonly',
        };
    };

    const shouldShow = (field: string): boolean => {
        return isFieldVisible(field, role, mode, ticketType);
    };

    const canEdit = (field: string): boolean => {
        return isFieldEditable(field, role, mode, ticketType);
    };

    const mustFill = (field: string): boolean => {
        return isFieldRequired(field, role, mode, ticketType);
    };

    return {
        controls,
        getField,
        shouldShow,
        canEdit,
        mustFill,
    };
}

export type { UserRole, FormMode, TicketType, FieldVisibility };
