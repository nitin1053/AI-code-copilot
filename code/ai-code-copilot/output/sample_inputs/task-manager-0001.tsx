import React, { useState, useEffect } from 'react';
import { Card, Button, Input } from '../ui/components';

interface TaskItem {
  id: number;
  title: string;
  completed: boolean;
  priority: string;
}

const TaskManager = () => {
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [newTask, setNewTask] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchTasks();
  }, []);

  const fetchTasks = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/tasks');
      const data = await response.json();
      setTasks(data);
    } catch (error) {
      console.error('Failed to fetch tasks:', error);
    }
    setLoading(false);
  };

  const addTask = async () => {
    if (!newTask.trim()) return;
    
    const taskData = {
      title: newTask,
      completed: false,
      priority: 'medium'
    };

    try {
      const response = await fetch('/api/tasks', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(taskData)
      });
      
      if (response.ok) {
        const newTaskItem = await response.json();
        setTasks([...tasks, newTaskItem]);
        setNewTask('');
      }
    } catch (error) {
      alert('Failed to add task');
    }
  };

  const toggleTask = (taskId: number) => {
    setTasks(tasks.map(task => 
      task.id === taskId 
        ? { ...task, completed: !task.completed }
        : task
    ));
  };

  const deleteTask = async (taskId: number) => {
    try {
      await fetch(`/api/tasks/${taskId}`, {
        method: 'DELETE'
      });
      setTasks(tasks.filter(task => task.id !== taskId));
    } catch (error) {
      console.error('Failed to delete task:', error);
    }
  };

  return (
    <div className="task-manager">
      <h1>Task Manager</h1>
      
      <div className="add-task-form">
        <Input
          value={newTask}
          onChange={(e) => setNewTask(e.target.value)}
          placeholder="Enter new task..."
        />
        <Button onClick={addTask}>Add Task</Button>
      </div>

      <div className="task-list">
        {tasks.map(task => (
          <Card key={task.id} className="task-item">
            <div className="task-content">
              <input
                type="checkbox"
                checked={task.completed}
                onChange={() => toggleTask(task.id)}
              />
              <span className={task.completed ? 'completed' : ''}>{task.title}</span>
              <span className={`priority ${task.priority}`}>{task.priority}</span>
            </div>
            <Button onClick={() => deleteTask(task.id)}>Delete</Button>
          </Card>
        ))}
      </div>

      {loading && <div>Loading tasks...</div>}
    </div>
  );
};

export default TaskManager;