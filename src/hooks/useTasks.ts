import { useCallback, useEffect, useMemo } from 'react';
import { useTaskStore } from '../store/taskStore';
import { useAuthStore } from '../store';
import { db } from '../db';
import { Task } from '../types';
import { generateId } from '../utils/idUtils';
import { syncReminders } from '../lib/notifications';
import { describeTaskReminder, withReminderDate } from '../lib/reminderPlan';

export function useTasks() {
  const {
    tasks,
    isLoading,
    setTasks,
    addTask: addTaskToStore,
    updateTask: updateTaskInStore,
    removeTask: removeTaskFromStore,
    setLoading,
  } = useTaskStore();

  const user = useAuthStore((s) => s.user);

  const loadTasks = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const localTasks = await db.tasks.where('userId').equals(user.id).toArray();
      setTasks(localTasks);
    } catch (err) {
      console.error('Error loading tasks:', err);
    } finally {
      setLoading(false);
    }
  }, [user, setLoading, setTasks]);

  useEffect(() => {
    if (user) {
      loadTasks();
    }
  }, [user, loadTasks]);

  const createTask = useCallback(async (data: Pick<Task, 'titulo' | 'descripcion' | 'prioridad' | 'deadline' | 'subtareas' | 'recordatorioHora'>) => {
    if (!user) return;

    const task: Task = withReminderDate({
      id: generateId(),
      userId: user.id,
      titulo: data.titulo,
      descripcion: data.descripcion,
      completada: false,
      prioridad: data.prioridad,
      deadline: data.deadline,
      recordatorioHora: data.recordatorioHora,
      subtareas: data.subtareas,
      creadoEn: new Date().toISOString(),
    });

    await db.tasks.add(task);
    addTaskToStore(task);

    const aviso = describeTaskReminder(task, task);
    void syncReminders({ ask: aviso !== null, confirm: aviso });
  }, [user, addTaskToStore]);

  const editTask = useCallback(async (id: string, updates: Partial<Task>) => {
    const previous = await db.tasks.get(id);
    if (!previous) return;
    const next = withReminderDate({ ...previous, ...updates }, previous);
    await db.tasks.put(next);
    updateTaskInStore(id, next);

    // Solo se confirma si cambió el momento del aviso, no al marcar una subtarea.
    const moved =
      next.recordatorioHora !== previous.recordatorioHora || next.deadline !== previous.deadline;
    const aviso = moved ? describeTaskReminder(next, next) : null;
    void syncReminders({ ask: aviso !== null, confirm: aviso });
  }, [updateTaskInStore]);

  const deleteTask = useCallback(async (id: string) => {
    try {
      await db.tasks.delete(id);
      removeTaskFromStore(id);
      void syncReminders();
    } catch (err) {
      console.error('Local delete task error:', err);
    }
  }, [removeTaskFromStore]);

  const toggleTask = useCallback(async (id: string) => {
    const task = tasks.find(t => t.id === id);
    if (!task) return;
    const nuevoEstado = !task.completada;
    await editTask(id, { completada: nuevoEstado });
  }, [tasks, editTask]);

  const toggleSubtask = useCallback(async (taskId: string, subtaskId: string) => {
    const task = tasks.find(t => t.id === taskId);
    if (!task) return;

    const updatedSubtasks = task.subtareas.map(s => {
      if (s.id === subtaskId) {
        return { ...s, completada: !s.completada };
      }
      return s;
    });

    const totalSubtasks = updatedSubtasks.length;
    const completedSubtasksCount = updatedSubtasks.filter(s => s.completada).length;
    const parentCompletada = totalSubtasks > 0 ? (completedSubtasksCount === totalSubtasks) : task.completada;

    await editTask(taskId, {
      subtareas: updatedSubtasks,
      completada: parentCompletada
    });
  }, [tasks, editTask]);

  const addSubtask = useCallback(async (taskId: string, subtaskName: string) => {
    const task = tasks.find(t => t.id === taskId);
    if (!task) return;

    const newSubtask = {
      id: generateId(),
      nombre: subtaskName,
      completada: false
    };

    const updatedSubtasks = [...task.subtareas, newSubtask];

    await editTask(taskId, {
      subtareas: updatedSubtasks,
      completada: false
    });
  }, [tasks, editTask]);

  const sortedTasks = useMemo(() => {
    return [...tasks].sort((a, b) =>
      new Date(b.creadoEn).getTime() - new Date(a.creadoEn).getTime()
    );
  }, [tasks]);

  return {
    tasks: sortedTasks,
    isLoading,
    createTask,
    editTask,
    deleteTask,
    toggleTask,
    toggleSubtask,
    addSubtask,
    loadTasks,
  };
}
