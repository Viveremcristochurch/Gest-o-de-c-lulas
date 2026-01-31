import { useState, useEffect } from 'react';
import { supabase } from '../supabase';
import { Cell } from '../../types';

export const useCells = () => {
    const [cells, setCells] = useState<Cell[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    // Fetch all cells
    const fetchCells = async () => {
        try {
            setLoading(true);
            const { data, error } = await supabase
                .from('cells')
                .select('*')
                .order('name');

            if (error) throw error;
            setCells(data || []);
        } catch (err: any) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    // Add new cell
    const addCell = async (newCell: Omit<Cell, 'id'>) => {
        try {
            const cell: Cell = {
                ...newCell,
                id: Math.random().toString(36).substr(2, 9),
            };

            const { error } = await supabase
                .from('cells')
                .insert([cell]);

            if (error) throw error;

            await fetchCells();
            return cell;
        } catch (err: any) {
            setError(err.message);
            throw err;
        }
    };

    // Update cell
    const updateCell = async (updatedCell: Cell) => {
        try {
            const { error } = await supabase
                .from('cells')
                .update(updatedCell)
                .eq('id', updatedCell.id);

            if (error) throw error;

            await fetchCells();
        } catch (err: any) {
            setError(err.message);
            throw err;
        }
    };

    // Delete cell
    const deleteCell = async (id: string) => {
        try {
            const { error } = await supabase
                .from('cells')
                .delete()
                .eq('id', id);

            if (error) throw error;

            await fetchCells();
        } catch (err: any) {
            setError(err.message);
            throw err;
        }
    };

    // Subscribe to realtime changes
    useEffect(() => {
        fetchCells();

        const channel = supabase
            .channel('cells-changes')
            .on('postgres_changes',
                { event: '*', schema: 'public', table: 'cells' },
                () => {
                    fetchCells();
                }
            )
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    }, []);

    return {
        cells,
        loading,
        error,
        addCell,
        updateCell,
        deleteCell,
        refetch: fetchCells,
    };
};
