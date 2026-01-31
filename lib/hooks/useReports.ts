import { useState, useEffect } from 'react';
import { supabase } from '../supabase';
import { Report } from '../../types';

export const useReports = (cellId?: string) => {
    const [reports, setReports] = useState<Report[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    // Fetch reports (optionally filtered by cellId)
    const fetchReports = async () => {
        try {
            setLoading(true);
            let query = supabase
                .from('reports')
                .select('*')
                .order('date', { ascending: false });

            // Filter by cell_id if provided (for leaders)
            if (cellId) {
                query = query.eq('cell_id', cellId);
            }

            const { data, error } = await query;

            if (error) throw error;
            setReports(data || []);
        } catch (err: any) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    // Add new report
    const addReport = async (newReport: Omit<Report, 'id'>) => {
        try {
            const report: Report = {
                ...newReport,
                id: Math.random().toString(36).substr(2, 9),
            };

            const { error } = await supabase
                .from('reports')
                .insert([report]);

            if (error) throw error;

            await fetchReports();
            return report;
        } catch (err: any) {
            setError(err.message);
            throw err;
        }
    };

    // Update report
    const updateReport = async (updatedReport: Report) => {
        try {
            const { error } = await supabase
                .from('reports')
                .update(updatedReport)
                .eq('id', updatedReport.id);

            if (error) throw error;

            await fetchReports();
        } catch (err: any) {
            setError(err.message);
            throw err;
        }
    };

    // Delete report
    const deleteReport = async (id: string) => {
        try {
            const { error } = await supabase
                .from('reports')
                .delete()
                .eq('id', id);

            if (error) throw error;

            await fetchReports();
        } catch (err: any) {
            setError(err.message);
            throw err;
        }
    };

    // Subscribe to realtime changes
    useEffect(() => {
        fetchReports();

        const channel = supabase
            .channel('reports-changes')
            .on('postgres_changes',
                { event: '*', schema: 'public', table: 'reports' },
                () => {
                    fetchReports();
                }
            )
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    }, [cellId]);

    return {
        reports,
        loading,
        error,
        addReport,
        updateReport,
        deleteReport,
        refetch: fetchReports,
    };
};
