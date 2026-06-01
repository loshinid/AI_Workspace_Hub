/**
 * Project Management Dashboard
 */
(function () {
  'use strict';

  document.addEventListener('DOMContentLoaded', () => {
    initKanbanDrag();
    initMarkNotificationsRead();
  });

  function initKanbanDrag() {
    const tasks = document.querySelectorAll('.kanban-task');
    const columns = document.querySelectorAll('.kanban-column-body');

    tasks.forEach((task) => {
      task.setAttribute('draggable', 'true');
      task.addEventListener('dragstart', (e) => {
        e.dataTransfer.setData('text/plain', task.id);
        task.classList.add('opacity-50');
      });
      task.addEventListener('dragend', () => task.classList.remove('opacity-50'));
    });

    columns.forEach((col) => {
      col.addEventListener('dragover', (e) => {
        e.preventDefault();
        col.classList.add('border-primary');
      });
      col.addEventListener('dragleave', () => col.classList.remove('border-primary'));
      col.addEventListener('drop', (e) => {
        e.preventDefault();
        col.classList.remove('border-primary');
        const id = e.dataTransfer.getData('text/plain');
        const task = document.getElementById(id);
        if (task) col.appendChild(task);
      });
    });
  }

  function initMarkNotificationsRead() {
    document.querySelectorAll('[data-mark-read]').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.notification-item.unread').forEach((n) => {
          n.classList.remove('unread');
        });
        if (window.showToast) showToast('All notifications marked as read');
      });
    });
  }
})();
