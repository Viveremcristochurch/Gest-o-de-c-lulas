import { useState, useEffect } from 'react';
import { supabase } from '../supabase';
import { AppNotification } from '../../types';

export const useNotifications = (cellId?: string) => {
    const [notifications, setNotifications] = useState<AppNotification[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    // Fetch notifications (optionally filtered by cellId)
    const fetchNotifications = async () => {
        try {
            setLoading(true);
            let query = supabase
                .from('notifications')
                .select('*')
                .order('date', { ascending: false });

            // Filter by cell_id if provided (for leaders)
            // Leaders see notifications for their cell OR global notifications (cell_id is null)
            if (cellId) {
                query = query.or(`cell_id.eq.${cellId},cell_id.is.null`);
            }

            const { data, error } = await query;

            if (error) throw error;
            setNotifications(data || []);
        } catch (err: any) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    // Add new notification
    const addNotification = async (
        title: string,
        message: string,
        type: 'visitor' | 'late' | 'event' | 'info' | 'notice',
        visitorPhone?: string,
        notifCellId?: string
    ) => {
        try {
            const notification: AppNotification = {
                id: Math.random().toString(36).substr(2, 9),
                title,
                message,
                date: new Date().toISOString(),
                isRead: false,
                type,
                visitorPhone,
                cellId: notifCellId,
            };

            const { error } = await supabase
                .from('notifications')
                .insert([notification]);

            if (error) throw error;

            await fetchNotifications();
            return notification;
        } catch (err: any) {
            setError(err.message);
            throw err;
        }
    };

    // Mark notification as read
    const markAsRead = async (id: string) => {
        try {
            const { error } = await supabase
                .from('notifications')
                .update({ is_read: true })
                .eq('id', id);

            if (error) throw error;

            await fetchNotifications();
        } catch (err: any) {
            setError(err.message);
            throw err;
        }
    };

    // Delete notification
    const deleteNotification = async (id: string) => {
        try {
            const { error } = await supabase
                .from('notifications')
                .delete()
                .eq('id', id);

            if (error) throw error;

            await fetchNotifications();
        } catch (err: any) {
            setError(err.message);
            throw err;
        }
    };

    // Subscribe to realtime changes
    useEffect(() => {
        fetchNotifications();

        const channel = supabase
            .channel('notifications-changes')
            .on('postgres_changes',
                { event: '*', schema: 'public', table: 'notifications' },
                () => {
                    fetchNotifications();
                }
            )
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    }, [cellId]);

    return {
        notifications,
        loading,
        error,
        addNotification,
        markAsRead,
        deleteNotification,
        refetch: fetchNotifications,
    };
};
