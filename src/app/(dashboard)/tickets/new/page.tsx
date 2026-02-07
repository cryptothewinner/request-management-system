'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import styles from './page.module.css';
import { useFieldControls, UserRole, TicketType } from '@/hooks/useFieldControls';

// Interfaces for new hierarchical structure
interface Category {
    id: string;
    name: string;
    icon: string;
}

interface SupportTeam {
    id: string;
    name: string;
    categoryId: string;
}

interface CallReason {
    key: string;
    text: string;
}

interface TicketTypeItem {
    id: string;
    name: string;
    icon: string;
    color: string;
}

interface Priority {
    id: string;
    name: string;
    color: string;
}

interface SystemItem {
    key: string;
    text: string;
}

export default function NewTicketPage() {
    const router = useRouter();

    // Auth State
    const [userRole, setUserRole] = useState<UserRole | null>(null);

    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState(false);

    // Metadata - SAP aligned
    const [categories, setCategories] = useState<Category[]>([]);
    const [supportTeams, setSupportTeams] = useState<SupportTeam[]>([]);
    const [ticketTypes, setTicketTypes] = useState<TicketTypeItem[]>([]);
    const [priorities, setPriorities] = useState<Priority[]>([]);
    const [callReasonsIncident, setCallReasonsIncident] = useState<CallReason[]>([]);
    const [callReasonsCR, setCallReasonsCR] = useState<CallReason[]>([]);
    const [systems, setSystems] = useState<SystemItem[]>([]);
    const [impactedUserCounts, setImpactedUserCounts] = useState<SystemItem[]>([]);
    const [impactedCustomerCounts, setImpactedCustomerCounts] = useState<SystemItem[]>([]);

    // Form data - Updated for BTC_ITSM_KT001_v3
    const [formData, setFormData] = useState({
        title: '',
        description: '',
        categoryId: '',         // Kategori
        supportTeamId: '',      // Destek Ekibi (Modül)
        callReasonId: '',       // Çağrı Nedeni
        ticketTypeId: 'ZINC',   // Incident is default usually
        priorityId: '2',        // Varsayılan: Yüksek
        systemId: '',           // Sistem (3 harfli)
        impactedUserCount: '',  // Etkilenen Kullanıcı Sayısı
        impactedCustomerCount: '', // Etkilenen Müşteri Sayısı
        externalReference: '',  // Harici Referans
        contactTypeId: '',      // Muhatap Tipi
        assigneeId: '',         // Danışman
    });

    // FIELD CONTROLS HOOK
    const { getField } = useFieldControls({
        role: userRole || 'CUSTOMER', // Default to CUSTOMER if null (safe fallback)
        mode: 'CREATE',
        ticketType: formData.ticketTypeId as TicketType
    });

    // File attachments
    const [attachments, setAttachments] = useState<{ file: File, base64: string }[]>([]);

    // Filtered support teams based on selected category
    const filteredSupportTeams = supportTeams.filter(
        st => st.categoryId === formData.categoryId
    );

    // Call reasons based on ticket type
    const currentCallReasons = formData.ticketTypeId === 'ZINC'
        ? callReasonsIncident
        : formData.ticketTypeId === 'ZCR'
            ? callReasonsCR
            : [];

    useEffect(() => {
        const fetchData = async () => {
            setLoading(true);
            try {
                // Fetch Auth & Metadata in parallel
                const [authRes, catRes, metaRes] = await Promise.all([
                    fetch('/api/auth/me'),
                    fetch('/api/categories'),
                    fetch('/api/metadata'),
                ]);

                // Handle Auth
                if (authRes.ok) {
                    const authData = await authRes.json();
                    if (authData.user && authData.user.role) {
                        setUserRole(authData.user.role as UserRole);
                    } else {
                        // Fallback or redirect if not logged in
                        setUserRole('CUSTOMER');
                    }
                } else {
                    // Not logged in? Redirect or set default
                    setUserRole('CUSTOMER');
                }

                const catData = await catRes.json();
                const metaData = await metaRes.json();

                if (catData.categories) setCategories(catData.categories);
                if (catData.supportTeams) setSupportTeams(catData.supportTeams);

                if (metaData.ticketTypes) setTicketTypes(metaData.ticketTypes);
                if (metaData.priorities) setPriorities(metaData.priorities);
                if (metaData.callReasonsIncident) setCallReasonsIncident(metaData.callReasonsIncident);
                if (metaData.callReasonsCR) setCallReasonsCR(metaData.callReasonsCR);
                if (metaData.systems) setSystems(metaData.systems);
                if (metaData.impactedUserCounts) setImpactedUserCounts(metaData.impactedUserCounts);
                if (metaData.impactedCustomerCounts) setImpactedCustomerCounts(metaData.impactedCustomerCounts);

                // Set default ticket type if available and not already set
                if (metaData.ticketTypes && metaData.ticketTypes.length > 0 && !formData.ticketTypeId) {
                    setFormData(prev => ({ ...prev, ticketTypeId: metaData.ticketTypes[0].id }));
                }

            } catch (err) {
                console.error('Failed to load data', err);
                setError('Veriler yüklenirken bir hata oluştu.');
            } finally {
                setLoading(false);
            }
        };

        fetchData();
    }, []);

    const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files) {
            const newFiles = Array.from(e.target.files);
            const processedFiles = await Promise.all(newFiles.map(async (file) => {
                return new Promise<{ file: File, base64: string }>((resolve, reject) => {
                    const reader = new FileReader();
                    reader.readAsDataURL(file);
                    reader.onload = () => resolve({
                        file,
                        base64: (reader.result as string).split(',')[1] // Remove 'data:image/png;base64,' prefix
                    });
                    reader.onerror = error => reject(error);
                });
            }));
            setAttachments(prev => [...prev, ...processedFiles]);
        }
    };

    const removeFile = (index: number) => {
        setAttachments(prev => prev.filter((_, i) => i !== index));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setSubmitting(true);
        setError('');

        try {
            // Validate required fields based on field controls
            const requiredFields = [
                'ticketTypeId', 'title', 'description', 'categoryId',
                'supportTeamId', 'callReasonId', 'systemId'
            ];

            for (const field of requiredFields) {
                const control = getField(field);
                if (control.isVisible && control.isRequired && !formData[field as keyof typeof formData]) {
                    // Find label
                    const label = field === 'ticketTypeId' ? 'Kayıt Tipi' :
                        field === 'title' ? 'Konu' :
                            field === 'description' ? 'Açıklama' :
                                field === 'categoryId' ? 'Kategori' :
                                    field === 'supportTeamId' ? 'Destek Ekibi' :
                                        field === 'callReasonId' ? 'Çağrı Nedeni' :
                                            field === 'systemId' ? 'Sistem' : field;

                    throw new Error(`Lütfen zorunlu alanları doldurunuz: ${label}`);
                }
            }

            const payload = {
                type: formData.ticketTypeId === 'ZINC' ? 'INCIDENT' : 'CR',
                title: formData.title,
                description: formData.description,
                priorityId: formData.priorityId,
                categoryId: formData.categoryId,      // Used as Cat2 (Module) -> Cat1
                supportTeamId: formData.supportTeamId,// Used as Cat1 (Support Team) -> Cat2

                // sending raw IDs
                categoryId_raw: formData.categoryId,
                supportTeamId_raw: formData.supportTeamId,

                callReasonId: formData.callReasonId,
                systemId: formData.systemId,
                urgency: formData.impactedUserCount,
                impact: formData.impactedCustomerCount,
                referenceNo: formData.externalReference,

                consultantId: formData.assigneeId,     // Optional based on role

                attachments: attachments.map(a => ({
                    ekname: a.file.name,
                    ekdata: a.base64
                }))
            };

            const res = await fetch('/api/tickets', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload),
            });

            if (!res.ok) throw new Error('Ticket oluşturulamadı');

            setSuccess(true);
            setTimeout(() => {
                router.push('/tickets');
            }, 2000);
        } catch (err: any) {
            setError(err.message || 'Bir hata oluştu');
            window.scrollTo(0, 0);
        } finally {
            setSubmitting(false);
        }
    };

    // Helper to render fields with control logic
    const renderField = (fieldName: string, label: string, component: React.ReactNode) => {
        const control = getField(fieldName);
        if (!control.isVisible) return null;

        return (
            <div className={styles.formGroup}>
                <label className={styles.label}>
                    {label} {control.isRequired && <span className={styles.required}>*</span>}
                </label>
                {component}
            </div>
        );
    };

    if (loading) return (
        <div className={styles.loading}>
            <div className={styles.spinner}></div>
            <p>Form Yükleniyor...</p>
        </div>
    );

    if (success) {
        return (
            <div className={styles.successContainer}>
                <div className={styles.successIcon}>✅</div>
                <h2>Ticket Başarıyla Oluşturuldu!</h2>
                <p>Yönlendiriliyorsunuz...</p>
            </div>
        );
    }

    return (
        <div className={styles.container}>
            <div className={styles.header}>
                <h1 className={styles.title}>Yeni Ticket Oluştur</h1>
            </div>

            {error && <div className={styles.error}>{error}</div>}

            <form onSubmit={handleSubmit} className={styles.form}>

                {/* 1. Ticket Tipi ve Sistem Bilgileri */}
                <div className={styles.section}>
                    <div className={styles.sectionTitle}>📝 Temel Bilgiler</div>
                    <div className={styles.row}>
                        {renderField('ticketTypeId', 'Kayıt Tipi', (
                            <div className={styles.radioGroup}>
                                {ticketTypes.map(type => (
                                    <label key={type.id} className={`${styles.radioLabel} ${formData.ticketTypeId === type.id ? styles.checked : ''}`}>
                                        <input
                                            type="radio"
                                            name="ticketType"
                                            value={type.id}
                                            checked={formData.ticketTypeId === type.id}
                                            onChange={e => setFormData({ ...formData, ticketTypeId: e.target.value })}
                                            className={styles.radioInput}
                                            disabled={getField('ticketTypeId').isDisabled}
                                        />
                                        <span className={styles.radioIcon}>{type.icon}</span>
                                        {type.name}
                                    </label>
                                ))}
                            </div>
                        ))}

                        {renderField('systemId', 'Sistem', (
                            <select
                                value={formData.systemId}
                                onChange={e => setFormData({ ...formData, systemId: e.target.value })}
                                className={styles.select}
                                disabled={getField('systemId').isDisabled}
                            >
                                <option value="">Sistem Seçiniz</option>
                                {systems.map(js => (
                                    <option key={js.key} value={js.key}>{js.text}</option>
                                ))}
                            </select>
                        ))}
                    </div>

                    <div className={styles.row}>
                        {renderField('title', 'Konu (Kısa Açıklama)', (
                            <input
                                type="text"
                                value={formData.title}
                                onChange={e => setFormData({ ...formData, title: e.target.value })}
                                className={styles.input}
                                placeholder="Örn: SAP Giriş Hatası"
                                disabled={getField('title').isDisabled}
                            />
                        ))}
                    </div>
                </div>

                {/* 2. Kategorizasyon */}
                <div className={styles.section}>
                    <div className={styles.sectionTitle}>📂 Sınıflandırma</div>
                    <div className={styles.row}>
                        {renderField('categoryId', 'Kategori', (
                            <select
                                value={formData.categoryId}
                                onChange={e => setFormData({ ...formData, categoryId: e.target.value, supportTeamId: '' })}
                                className={styles.select}
                                disabled={getField('categoryId').isDisabled}
                            >
                                <option value="">Kategori Seçiniz</option>
                                {categories.map(cat => (
                                    <option key={cat.id} value={cat.id}>{cat.name}</option>
                                ))}
                            </select>
                        ))}

                        {renderField('supportTeamId', 'Destek Ekibi', (
                            <select
                                value={formData.supportTeamId}
                                onChange={e => setFormData({ ...formData, supportTeamId: e.target.value })}
                                className={styles.select}
                                disabled={!formData.categoryId || getField('supportTeamId').isDisabled}
                            >
                                <option value="">Destek Ekibi Seçiniz</option>
                                {filteredSupportTeams.map(team => (
                                    <option key={team.id} value={team.id}>{team.name}</option>
                                ))}
                            </select>
                        ))}
                    </div>

                    <div className={styles.row}>
                        {renderField('callReasonId', 'Çağrı Nedeni', (
                            <select
                                value={formData.callReasonId}
                                onChange={e => setFormData({ ...formData, callReasonId: e.target.value })}
                                className={styles.select}
                                disabled={!formData.ticketTypeId || getField('callReasonId').isDisabled}
                            >
                                <option value="">Çağrı Nedeni Seçiniz</option>
                                {currentCallReasons.map(reason => (
                                    <option key={reason.key} value={reason.key}>{reason.text}</option>
                                ))}
                            </select>
                        ))}

                        {renderField('priorityId', 'Öncelik', (
                            <select
                                value={formData.priorityId}
                                onChange={e => setFormData({ ...formData, priorityId: e.target.value })}
                                className={styles.select}
                                disabled={getField('priorityId').isDisabled}
                            >
                                {priorities.map(p => (
                                    <option key={p.id} value={p.id}>{p.name}</option>
                                ))}
                            </select>
                        ))}
                    </div>
                </div>

                {/* 3. Etki Analizi (Sadece Incident için anlamlı olabilir ama analizde istenmiş) */}
                <div className={styles.section}>
                    <div className={styles.sectionTitle}>📊 Etki Analizi</div>
                    <div className={styles.row}>
                        {renderField('impactedUserCount', 'Etkilenen Kullanıcı Sayısı', (
                            <select
                                value={formData.impactedUserCount}
                                onChange={e => setFormData({ ...formData, impactedUserCount: e.target.value })}
                                className={styles.select}
                                disabled={getField('impactedUserCount').isDisabled}
                            >
                                <option value="">Seçiniz</option>
                                {impactedUserCounts.map(i => (
                                    <option key={i.key} value={i.key}>{i.text}</option>
                                ))}
                            </select>
                        ))}

                        {renderField('impactedCustomerCount', 'Etkilenen Müşteri Sayısı', (
                            <select
                                value={formData.impactedCustomerCount}
                                onChange={e => setFormData({ ...formData, impactedCustomerCount: e.target.value })}
                                className={styles.select}
                                disabled={getField('impactedCustomerCount').isDisabled}
                            >
                                <option value="">Seçiniz</option>
                                {impactedCustomerCounts.map(i => (
                                    <option key={i.key} value={i.key}>{i.text}</option>
                                ))}
                            </select>
                        ))}
                    </div>
                </div>

                {/* 4. Ek Alanlar (Admin/SD Specific) */}
                {(getField('contactTypeId').isVisible || getField('assigneeId').isVisible || getField('externalReference').isVisible) && (
                    <div className={styles.section}>
                        <div className={styles.sectionTitle}>🔒 Ek Bilgiler</div>
                        <div className={styles.row}>
                            {renderField('externalReference', 'Harici Referans No', (
                                <input
                                    type="text"
                                    className={styles.input}
                                    value={formData.externalReference}
                                    onChange={e => setFormData({ ...formData, externalReference: e.target.value })}
                                    disabled={getField('externalReference').isDisabled}
                                />
                            ))}

                            {renderField('contactTypeId', 'Muhatap Tipi', (
                                <input
                                    type="text"
                                    className={styles.input}
                                    value={formData.contactTypeId}
                                    onChange={e => setFormData({ ...formData, contactTypeId: e.target.value })}
                                    placeholder="Manuel Giriş (Geçici)"
                                    disabled={getField('contactTypeId').isDisabled}
                                />
                            ))}

                            {renderField('assigneeId', 'Atanan Danışman', (
                                <input
                                    type="text"
                                    className={styles.input}
                                    value={formData.assigneeId}
                                    onChange={e => setFormData({ ...formData, assigneeId: e.target.value })}
                                    placeholder="Danışman No"
                                    disabled={getField('assigneeId').isDisabled}
                                />
                            ))}
                        </div>
                    </div>
                )}

                {/* 5. Detaylı Açıklama (Herkes görebilir) */}
                <div className={styles.section}>
                    <div className={styles.sectionTitle}>📄 Detaylar</div>
                    {renderField('description', 'Açıklama', (
                        <textarea
                            value={formData.description}
                            onChange={e => setFormData({ ...formData, description: e.target.value })}
                            className={styles.textarea}
                            rows={6}
                            placeholder="Sorunu detaylı bir şekilde açıklayınız..."
                            disabled={getField('description').isDisabled}
                        />
                    ))}

                    {/* Dosya Yükleme */}
                    {renderField('attachments', 'Ek Dosyalar', (
                        <div className={styles.fileUpload}>
                            <input
                                type="file"
                                id="fileInput"
                                multiple
                                onChange={handleFileChange}
                                className={styles.fileInput}
                                disabled={getField('attachments').isDisabled}
                            />
                            <label htmlFor="fileInput" className={styles.fileLabel}>
                                📁 Dosyaları buraya sürükleyin veya seçmek için tıklayın
                            </label>
                            {attachments.length > 0 && (
                                <div className={styles.fileList}>
                                    {attachments.map((file, index) => (
                                        <div key={index} className={styles.fileItem}>
                                            <span>{file.file.name} ({(file.file.size / 1024).toFixed(1)} KB)</span>
                                            <button
                                                type="button"
                                                onClick={() => removeFile(index)}
                                                className={styles.removeFileBtn}
                                                disabled={getField('attachments').isDisabled}
                                            >
                                                ✕
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    ))}
                </div>

                <div className={styles.actions}>
                    <button type="button" onClick={() => router.back()} className={styles.cancelButton}>
                        İptal
                    </button>
                    <button type="submit" className={styles.submitButton} disabled={submitting}>
                        {submitting ? 'Oluştur' : 'Ticket Oluştur'}
                    </button>
                </div>
            </form>
        </div>
    );
}
