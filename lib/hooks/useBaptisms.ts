import { useState, useEffect } from 'react';
import { supabase } from '../supabase';
import { Baptism } from '../../types';

export const useBaptisms = () => {
    const [baptisms, setBaptisms] = useState<Baptism[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    // Fetch all baptisms
    const fetchBaptisms = async () => {
        try {
            setLoading(true);
            const { data, error } = await supabase
                .from('baptisms')
                .select('*')
                .order('date', { ascending: false });

            if (error) throw error;
            setBaptisms(data || []);
        } catch (err: any) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    // Add new baptism
    const addBaptism = async (newBaptism: Omit<Baptism, 'id'>) => {
        try {
            const baptism: Baptism = {
                ...newBaptism,
                id: Math.random().toString(36).substr(2, 9),
            };

            const { error } = await supabase
                .from('baptisms')
                .insert([baptism]);

            if (error) throw error;

            await fetchBaptisms();
            return baptism;
        } catch (err: any) {
            setError(err.message);
            throw err;
        }
    };

    // Subscribe to realtime changes
    useEffect(() => {
        fetchBaptisms();

        const channel = supabase
            .channel('baptisms-changes')
            .on('postgres_changes',
                { event: '*', schema: 'public', table: 'baptisms' },
                () => {
                    fetchBaptisms();
                }
            )
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    }, []);

    return {
        baptisms,
        loading,
        error,
        addBaptism,
        refetch: fetchBaptisms,
    };
};
