'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

interface EffortEntryFormProps {
    ticketId: string;
    onSuccess?: () => void;
}

export default function EffortEntryForm({ ticketId, onSuccess }: EffortEntryFormProps) {
    const [effort, setEffort] = useState<number>(0);
    const [description, setDescription] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const router = useRouter();

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');

        // Validation
        if (description.length < 50) {
            setError('Açıklama en az 50 karakter olmalıdır.');
            return;
        }
        if (effort <= 0) {
            setError('Efor 0\'dan büyük olmalıdır.');
            return;
        }

        setLoading(true);

        try {
            const res = await fetch(`/api/tickets/${ticketId}/effort`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ effort, description }),
            });

            if (!res.ok) {
                const json = await res.json();
                throw new Error(json.error || 'Failed to submit effort');
            }

            setDescription('');
            setEffort(0);
            if (onSuccess) onSuccess();
            router.refresh();
        } catch (err: any) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="card p-4 mt-4">
            <h3 className="text-lg font-bold mb-2">Efor Girişi</h3>
            <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                    <label className="block text-sm font-medium mb-1">Harcanan Efor (Saat)</label>
                    <input
                        type="number"
                        step="0.5"
                        min="0.5"
                        value={effort}
                        onChange={(e) => setEffort(parseFloat(e.target.value))}
                        className="input w-full"
                        required
                    />
                </div>
                <div>
                    <label className="block text-sm font-medium mb-1">Açıklama (Min 50 karakter)</label>
                    <textarea
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        className="textarea w-full h-24"
                        placeholder="Yapılan işlemi detaylı açıklayınız..."
                        required
                    />
                    <div className="text-xs text-right text-gray-500 mt-1">
                        {description.length}/50
                    </div>
                </div>

                {error && <div className="text-red-500 text-sm">{error}</div>}

                <button
                    type="submit"
                    className="btn btn-primary w-full"
                    disabled={loading || description.length < 50}
                >
                    {loading ? 'Kaydediliyor...' : 'Efor Gir ve Kaydet'}
                </button>
            </form>
        </div>
    );
}
