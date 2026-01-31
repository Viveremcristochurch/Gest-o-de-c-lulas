import { useState, useEffect } from 'react';
import { supabase } from '../supabase';
import { Share } from '../../types';

export const useShares = () => {
    const [shares, setShares] = useState<Share[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    // Fetch all shares
    const fetchShares = async () => {
        try {
            setLoading(true);
            const { data, error } = await supabase
                .from('shares')
                .select('*')
                .order('date', { ascending: false });

            if (error) throw error;
            setShares(data || []);
        } catch (err: any) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    // Add new share
    const addShare = async (newShare: Omit<Share, 'id'>) => {
        try {
            const share: Share = {
                ...newShare,
                id: Math.random().toString(36).substr(2, 9),
            };

            const { error } = await supabase
                .from('shares')
                .insert([share]);

            if (error) throw error;

            await fetchShares();
            return share;
        } catch (err: any) {
            setError(err.message);
            throw err;
        }
    };

    // Delete share
    const deleteShare = async (id: string) => {
        try {
            const { error } = await supabase
                .from('shares')
                .delete()
                .eq('id', id);

            if (error) throw error;

            await fetchShares();
        } catch (err: any) {
            setError(err.message);
            throw err;
        }
    };

    // Subscribe to realtime changes
    useEffect(() => {
        fetchShares();

        const channel = supabase
            .channel('shares-changes')
            .on('postgres_changes',
                { event: '*', schema: 'public', table: 'shares' },
                () => {
                    fetchShares();
                }
            )
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    }, []);

    return {
        shares,
        loading,
        error,
        addShare,
        deleteShare,
        refetch: fetchShares,
    };
};
