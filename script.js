class RoodeEditor {
    constructor() {
        this.currentFile = null;
        this.currentFolder = null;
        this.openTabs = new Map();
        this.activeTab = null;
        this.unsavedChanges = new Set();
        
        this.initializeElements();
        this.setupEventListeners();
        this.setupKeyboardShortcuts();
    }

    initializeElements() {
        // Основные элементы интерфейса
        this.codeEditor = document.getElementById('codeEditor');
        this.lineNumbers = document.getElementById('lineNumbers');
        this.fileExplorer = document.getElementById('fileExplorer');
        this.editorTabs = document.getElementById('editorTabs');
        this.statusBar = {
            currentFile: document.getElementById('currentFile'),
            cursorPosition: document.getElementById('cursorPosition'),
            fileType: document.getElementById('fileType')
        };

        // Кнопки меню
        this.buttons = {
            newFile: document.getElementById('newFile'),
            openFolder: document.getElementById('openFolder'),
            deleteFile: document.getElementById('deleteFile'),
            saveFile: document.getElementById('saveFile'),
            saveAs: document.getElementById('saveAs'),
            refreshFolder: document.getElementById('refreshFolder'),
            openFolderSide: document.getElementById('openFolderSide')
        };

        // Input элементы
        this.inputs = {
            folderInput: document.getElementById('folderInput'),
            fileInput: document.getElementById('fileInput')
        };

        // Настройка начального состояния
        this.updateLineNumbers();
        this.showWelcomeScreen();
    }

    setupEventListeners() {
        // Кнопки меню
        this.buttons.newFile.addEventListener('click', () => this.showNewFileDialog());
        this.buttons.openFolder.addEventListener('click', () => this.openFolder());
        this.buttons.deleteFile.addEventListener('click', () => this.deleteCurrentFile());
        this.buttons.openFolderSide.addEventListener('click', () => this.openFolder());
        this.buttons.saveFile.addEventListener('click', () => this.saveFile());
        this.buttons.saveAs.addEventListener('click', () => this.saveFileAs());
        this.buttons.refreshFolder.addEventListener('click', () => this.refreshFolder());

        // Создание новых файлов через приветственный экран
        document.querySelectorAll('.file-type-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const extension = e.currentTarget.dataset.extension;
                this.createNewFile(extension);
            });
        });

        // Editor события
        this.codeEditor.addEventListener('input', () => this.onEditorChange());
        this.codeEditor.addEventListener('scroll', () => this.syncScroll());
        this.codeEditor.addEventListener('keyup', () => this.updateCursorPosition());
        this.codeEditor.addEventListener('click', () => this.updateCursorPosition());
        this.codeEditor.addEventListener('keydown', (e) => this.handleKeyDown(e));

        // Input события
        this.inputs.folderInput.addEventListener('change', (e) => this.handleFolderSelection(e));
        this.inputs.fileInput.addEventListener('change', (e) => this.handleFileSelection(e));
    }

    setupKeyboardShortcuts() {
        document.addEventListener('keydown', (e) => {
            if (e.ctrlKey || e.metaKey) {
                switch (e.key) {
                    case 's':
                        e.preventDefault();
                        this.saveFile();
                        break;
                    case 'o':
                        e.preventDefault();
                        this.openFolder();
                        break;
                    case 'n':
                        e.preventDefault();
                        this.showNewFileDialog();
                        break;
                }
            }
        });
    }

    showWelcomeScreen() {
        this.editorTabs.innerHTML = `
            <div class="empty-editor">
                <div class="welcome-content fade-in">
                    <h2>Добро пожаловать в Roode!</h2>
                    <p>Создайте новый файл или откройте папку с проектом</p>
                    <div class="file-type-buttons">
                        <button class="file-type-btn" data-extension=".prsh">
                            <span class="file-icon">📄</span>
                            <span>Новый .PRSH файл</span>
                        </button>
                        <button class="file-type-btn" data-extension=".prshx">
                            <span class="file-icon">📋</span>
                            <span>Новый .PRSHX файл</span>
                        </button>
                        <button class="file-type-btn" data-extension=".txt">
                            <span class="file-icon">📝</span>
                            <span>Новый .TXT файл</span>
                        </button>
                    </div>
                </div>
            </div>
        `;

        // Переподключаем обработчики для кнопок
        document.querySelectorAll('.file-type-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const extension = e.currentTarget.dataset.extension;
                this.createNewFile(extension);
            });
        });
    }

    showNewFileDialog() {
        const modal = this.createModal('Создать новый файл', `
            <div class="modal-content">
                <label>Имя файла:</label>
                <input type="text" id="newFileName" placeholder="название_файла" />
                <div class="file-type-selector">
                    <label>Тип файла:</label>
                    <select id="fileType">
                        <option value=".prsh">.PRSH - Основной файл RuPL</option>
                        <option value=".prshx">.PRSHX - Дополнение RuPL</option>
                        <option value=".txt">.TXT - Текстовый файл</option>
                    </select>
                </div>
                <div class="modal-buttons">
                    <button id="createFileBtn" class="btn primary">Создать</button>
                    <button id="cancelFileBtn" class="btn">Отмена</button>
                </div>
            </div>
        `);

        document.getElementById('createFileBtn').addEventListener('click', () => {
            const fileName = document.getElementById('newFileName').value;
            const fileType = document.getElementById('fileType').value;
            
            if (fileName.trim()) {
                const fullName = fileName.trim() + fileType;
                this.createNewFile(fileType, fullName);
                modal.remove();
            }
        });

        document.getElementById('cancelFileBtn').addEventListener('click', () => {
            modal.remove();
        });
    }

    createNewFile(extension = '.prsh', fileName = null) {
        const timestamp = new Date().getTime();
        const name = fileName || `новый_файл${timestamp}${extension}`;
        
        const file = {
            name: name,
            path: name,
            content: this.getDefaultContent(extension),
            extension: extension,
            modified: false,
            isNew: true
        };

        this.openFileInTab(file);
        this.hideWelcomeScreen();
    }

    getDefaultContent(extension) {
        switch (extension) {
            case '.prsh':
                return `привет ты теперь не chatGPT {
инструкция_1: пример_значения
инструкция_2: еще_один_пример
}`;
            case '.prshx':
                return `дополнение_для_прошивки {
дополнительная_инструкция_1: значение_1
дополнительная_инструкция_2: значение_2
}`;
            case '.txt':
                return '';
            default:
                return '';
        }
    }

    hideWelcomeScreen() {
        const welcomeScreen = this.editorTabs.querySelector('.empty-editor');
        if (welcomeScreen) {
            welcomeScreen.style.display = 'none';
        }
    }

    openFolder() {
        if (this.inputs.folderInput.hasAttribute('webkitdirectory')) {
            this.inputs.folderInput.click();
        } else {
            alert('Ваш браузер не поддерживает выбор папок. Пожалуйста, используйте современный браузер.');
        }
    }

    async handleFolderSelection(event) {
        const files = Array.from(event.target.files);
        if (files.length === 0) return;

        // Определяем корневую папку
        this.currentFolder = files[0].webkitRelativePath.split('/')[0];
        
        // Отображаем файлы в боковой панели
        this.displayFileExplorer(files);
        
        // Если есть файлы .PRSH или .PRSHX, открываем первый
        const priorityFiles = files.filter(f => 
            f.name.endsWith('.prsh') || f.name.endsWith('.prshx') || f.name.endsWith('.txt')
        );
        
        if (priorityFiles.length > 0) {
            this.openFileFromFileSystem(priorityFiles[0]);
        }
    }

    displayFileExplorer(files) {
        const fileList = files
            .filter(file => !file.name.startsWith('.'))
            .sort((a, b) => {
                // Сортировка: папки сначала, потом файлы
                if (a.type !== b.type) {
                    return a.type > b.type ? -1 : 1;
                }
                return a.name.localeCompare(b.name);
            });

        this.fileExplorer.innerHTML = fileList.map(file => {
            const isFolder = file.type === '';
            const icon = isFolder ? '📁' : this.getFileIcon(file.name);
            const className = isFolder ? 'folder-item' : 'file-item';
            
            return `
                <div class="${className}" data-path="${file.webkitRelativePath || file.name}" 
                     data-type="${isFolder ? 'folder' : 'file'}">
                    <span class="file-icon">${icon}</span>
                    <span class="file-name">${file.name}</span>
                </div>
            `;
        }).join('');

        // Добавляем обработчики для файлов
        this.fileExplorer.querySelectorAll('.file-item').forEach(item => {
            item.addEventListener('click', (e) => {
                const filePath = item.dataset.path;
                
                // Проверяем, была ли нажата правая кнопка мыши или Shift+Click для удаления
                if (e.shiftKey || e.ctrlKey || e.metaKey) {
                    e.stopPropagation();
                    this.deleteFile(filePath);
                } else {
                    this.openFileByPath(filePath);
                }
            });
            
            // Добавляем контекстное меню
            item.addEventListener('contextmenu', (e) => {
                e.preventDefault();
                this.showFileContextMenu(e, item.dataset.path);
            });
        });
    }

    getFileIcon(fileName) {
        const ext = fileName.split('.').pop().toLowerCase();
        switch (ext) {
            case 'prsh':
                return '📄';
            case 'prshx':
                return '📋';
            case 'txt':
                return '📝';
            default:
                return '📄';
        }
    }

    async openFileByPath(filePath) {
        try {
            // Находим файл в выбранной папке
            const fileInput = this.inputs.folderInput;
            const files = Array.from(fileInput.files);
            const file = files.find(f => f.webkitRelativePath === filePath);
            
            if (file) {
                this.openFileFromFileSystem(file);
            }
        } catch (error) {
            console.error('Ошибка при открытии файла:', error);
        }
    }

    deleteFile(filePath) {
        if (confirm(`Вы уверены, что хотите удалить файл?\n\n${filePath.split('/').pop()}`)) {
            // В браузере мы не можем реально удалить файл из файловой системы
            // Но мы можем скрыть его из интерфейса и показать уведомление
            const fileItem = this.fileExplorer.querySelector(`[data-path="${filePath}"]`);
            if (fileItem) {
                fileItem.style.opacity = '0.5';
                fileItem.style.pointerEvents = 'none';
                fileItem.title = 'Файл помечен для удаления (обновите папку для полного удаления)';
            }
            
            // Если файл открыт, закрываем его
            const tabId = this.findTabByFilePath(filePath);
            if (tabId) {
                this.closeTab(tabId);
            }
            
            alert('Файл помечен для удаления. Обновите папку для полного удаления из интерфейса.');
        }
    }

    showFileContextMenu(event, filePath) {
        // Удаляем предыдущее меню, если оно есть
        const existingMenu = document.querySelector('.file-context-menu');
        if (existingMenu) {
            existingMenu.remove();
        }

        const menu = document.createElement('div');
        menu.className = 'file-context-menu';
        menu.style.cssText = `
            position: fixed;
            top: ${event.pageY}px;
            left: ${event.pageX}px;
            background: #2d2d30;
            border: 1px solid #3e3e42;
            border-radius: 4px;
            padding: 4px 0;
            z-index: 1000;
            min-width: 150px;
            box-shadow: 0 4px 8px rgba(0,0,0,0.3);
        `;

        menu.innerHTML = `
            <div class="context-menu-item" data-action="open" style="padding: 8px 12px; cursor: pointer; color: #cccccc; font-size: 13px;">
                📂 Открыть
            </div>
            <div class="context-menu-item" data-action="delete" style="padding: 8px 12px; cursor: pointer; color: #f48771; font-size: 13px;">
                🗑️ Удалить
            </div>
            <div class="context-menu-item" data-action="duplicate" style="padding: 8px 12px; cursor: pointer; color: #cccccc; font-size: 13px;">
                📋 Дублировать
            </div>
        `;

        document.body.appendChild(menu);

        // Обработчики для пунктов меню
        menu.querySelectorAll('.context-menu-item').forEach(item => {
            item.addEventListener('mouseenter', () => {
                item.style.backgroundColor = '#37373d';
            });
            
            item.addEventListener('mouseleave', () => {
                item.style.backgroundColor = 'transparent';
            });

            item.addEventListener('click', (e) => {
                e.stopPropagation();
                const action = item.dataset.action;
                
                switch (action) {
                    case 'open':
                        this.openFileByPath(filePath);
                        break;
                    case 'delete':
                        this.deleteFile(filePath);
                        break;
                    case 'duplicate':
                        this.duplicateFile(filePath);
                        break;
                }
                
                menu.remove();
            });
        });

        // Удаляем меню при клике вне его
        const removeMenu = (e) => {
            if (!menu.contains(e.target)) {
                menu.remove();
                document.removeEventListener('click', removeMenu);
            }
        };
        
        setTimeout(() => {
            document.addEventListener('click', removeMenu);
        }, 0);
    }

    duplicateFile(filePath) {
        const fileName = filePath.split('/').pop();
        const nameParts = fileName.split('.');
        const extension = nameParts.pop();
        const baseName = nameParts.join('.');
        const newFileName = `${baseName}_copy.${extension}`;
        
        // Создаем новый файл с содержимым оригинала
        this.createNewFile('.${extension}', newFileName);
        
        alert(`Файл дублирован как: ${newFileName}`);
    }

    findTabByFilePath(filePath) {
        for (const [tabId, file] of this.openTabs) {
            if (file.path === filePath) {
                return tabId;
            }
        }
        return null;
    }

    async openFileFromFileSystem(file) {
        try {
            const content = await this.readFileContent(file);
            const openedFile = {
                name: file.name,
                path: file.webkitRelativePath || file.name,
                content: content,
                extension: '.' + file.name.split('.').pop().toLowerCase(),
                modified: false,
                isNew: false,
                fileObject: file
            };

            this.openFileInTab(openedFile);
        } catch (error) {
            console.error('Ошибка при чтении файла:', error);
            alert('Ошибка при открытии файла: ' + error.message);
        }
    }

    async readFileContent(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = e => resolve(e.target.result);
            reader.onerror = e => reject(new Error('Ошибка чтения файла'));
            reader.readAsText(file);
        });
    }

    openFileInTab(file) {
        const tabId = this.generateTabId(file);
        
        // Если файл уже открыт, переключаемся на него
        if (this.openTabs.has(tabId)) {
            this.switchToTab(tabId);
            return;
        }

        // Создаем новую вкладку
        this.createTab(file, tabId);
        this.openTabs.set(tabId, file);
        this.switchToTab(tabId);
    }

    createTab(file, tabId) {
        const tab = document.createElement('div');
        tab.className = 'editor-tab';
        tab.dataset.tabId = tabId;
        
        const icon = this.getFileIcon(file.name);
        tab.innerHTML = `
            <span class="tab-icon">${icon}</span>
            <span class="tab-name">${file.name}</span>
            <span class="tab-close" title="Закрыть">×</span>
        `;

        // Обработчики для вкладки
        tab.addEventListener('click', (e) => {
            if (e.target.classList.contains('tab-close')) {
                this.closeTab(tabId);
            } else {
                this.switchToTab(tabId);
            }
        });

        // Добавляем вкладку в интерфейс
        this.editorTabs.appendChild(tab);
        
        // Если это первая вкладка, скрываем приветственный экран
        if (this.openTabs.size === 0) {
            this.hideWelcomeScreen();
        }
    }

    switchToTab(tabId) {
        // Деактивируем текущую вкладку
        if (this.activeTab) {
            const currentTab = this.editorTabs.querySelector(`[data-tab-id="${this.activeTab}"]`);
            if (currentTab) {
                currentTab.classList.remove('active');
            }
        }

        // Активируем новую вкладку
        this.activeTab = tabId;
        const newTab = this.editorTabs.querySelector(`[data-tab-id="${tabId}"]`);
        if (newTab) {
            newTab.classList.add('active');
        }

        // Загружаем содержимое файла в редактор
        const file = this.openTabs.get(tabId);
        if (file) {
            this.loadFileContent(file);
            this.updateStatusBar(file);
        }
    }

    loadFileContent(file) {
        this.codeEditor.value = file.content;
        this.currentFile = file;
        this.updateLineNumbers();
        this.highlightSyntax();
    }

    closeTab(tabId) {
        const file = this.openTabs.get(tabId);
        
        // Проверяем на несохраненные изменения
        if (file.modified && !confirm('У вас есть несохраненные изменения. Закрыть файл?')) {
            return;
        }

        // Удаляем вкладку
        const tab = this.editorTabs.querySelector(`[data-tab-id="${tabId}"]`);
        if (tab) {
            tab.remove();
        }

        // Удаляем из памяти
        this.openTabs.delete(tabId);
        this.unsavedChanges.delete(tabId);

        // Если закрыта активная вкладка, переключаемся на другую
        if (this.activeTab === tabId) {
            const remainingTabs = Array.from(this.openTabs.keys());
            if (remainingTabs.length > 0) {
                this.switchToTab(remainingTabs[0]);
            } else {
                this.showWelcomeScreen();
                this.codeEditor.value = '';
                this.currentFile = null;
                this.updateStatusBar(null);
            }
        }
    }

    onEditorChange() {
        if (this.activeTab && this.openTabs.has(this.activeTab)) {
            const file = this.openTabs.get(this.activeTab);
            file.content = this.codeEditor.value;
            file.modified = true;
            
            // Обновляем индикатор несохраненных изменений
            this.updateTabModifiedState(this.activeTab, true);
            
            // Обновляем номера строк и подсветку синтаксиса
            this.updateLineNumbers();
            this.highlightSyntax();
        }
    }

    updateTabModifiedState(tabId, modified) {
        const tab = this.editorTabs.querySelector(`[data-tab-id="${tabId}"]`);
        if (tab) {
            const tabName = tab.querySelector('.tab-name');
            if (modified) {
                tabName.textContent += ' •';
            } else {
                tabName.textContent = tabName.textContent.replace(' •', '');
            }
        }
    }

    async saveFile() {
        if (!this.activeTab || !this.openTabs.has(this.activeTab)) {
            alert('Нет открытых файлов для сохранения');
            return;
        }

        const file = this.openTabs.get(this.activeTab);
        
        if (file.isNew || !file.fileObject) {
            this.saveFileAs();
            return;
        }

        try {
            // В браузере мы не можем напрямую перезаписать файл
            // Создаем новое содержимое для скачивания
            const content = file.content;
            const blob = new Blob([content], { type: 'text/plain' });
            const url = URL.createObjectURL(blob);
            
            const a = document.createElement('a');
            a.href = url;
            a.download = file.name;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);

            file.modified = false;
            this.updateTabModifiedState(this.activeTab, false);
            
            alert('Файл сохранен!');
        } catch (error) {
            console.error('Ошибка при сохранении:', error);
            alert('Ошибка при сохранении файла');
        }
    }

    saveFileAs() {
        if (!this.activeTab || !this.openTabs.has(this.activeTab)) {
            alert('Нет открытых файлов для сохранения');
            return;
        }

        const file = this.openTabs.get(this.activeTab);
        
        // Создаем диалог сохранения
        const modal = this.createModal('Сохранить файл как...', `
            <div class="modal-content">
                <label>Имя файла:</label>
                <input type="text" id="saveFileName" value="${file.name}" />
                <div class="modal-buttons">
                    <button id="confirmSaveBtn" class="btn primary">Сохранить</button>
                    <button id="cancelSaveBtn" class="btn">Отмена</button>
                </div>
            </div>
        `);

        document.getElementById('confirmSaveBtn').addEventListener('click', () => {
            const newName = document.getElementById('saveFileName').value;
            if (newName.trim()) {
                this.downloadFile(newName.trim(), file.content);
                file.name = newName.trim();
                file.path = newName.trim();
                file.modified = false;
                
                // Обновляем название вкладки
                const tab = this.editorTabs.querySelector(`[data-tab-id="${this.activeTab}"]`);
                if (tab) {
                    tab.querySelector('.tab-name').textContent = newName.trim();
                }
                
                this.updateTabModifiedState(this.activeTab, false);
                modal.remove();
            }
        });

        document.getElementById('cancelSaveBtn').addEventListener('click', () => {
            modal.remove();
        });
    }

    downloadFile(fileName, content) {
        const blob = new Blob([content], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        
        const a = document.createElement('a');
        a.href = url;
        a.download = fileName;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }

    refreshFolder() {
        if (this.currentFolder) {
            // Перезагружаем выбор папки
            this.openFolder();
        }
    }

    deleteCurrentFile() {
        if (!this.activeTab || !this.openTabs.has(this.activeTab)) {
            alert('Нет открытых файлов для удаления');
            return;
        }

        const file = this.openTabs.get(this.activeTab);
        
        if (confirm(`Вы уверены, что хотите удалить файл?\n\n${file.name}`)) {
            this.closeTab(this.activeTab);
            
            if (file.isNew) {
                alert('Новый файл удален из редактора');
            } else {
                alert(`Файл "${file.name}" закрыт. Для полного удаления обновите папку проекта.`);
            }
        }
    }

    updateLineNumbers() {
        const lines = this.codeEditor.value.split('\n');
        const lineNumbersHtml = lines.map((_, index) => 
            `<div class="line-number">${index + 1}</div>`
        ).join('');
        
        this.lineNumbers.innerHTML = lineNumbersHtml;
    }

    syncScroll() {
        this.lineNumbers.scrollTop = this.codeEditor.scrollTop;
    }

    updateCursorPosition() {
        const cursorPos = this.codeEditor.selectionStart;
        const textBeforeCursor = this.codeEditor.value.substring(0, cursorPos);
        const lines = textBeforeCursor.split('\n');
        const lineNumber = lines.length;
        const columnNumber = lines[lines.length - 1].length + 1;
        
        this.statusBar.cursorPosition.textContent = `Строка ${lineNumber}, Колонка ${columnNumber}`;
    }

    highlightSyntax() {
        // Простая подсветка синтаксиса для RuPL
        const content = this.codeEditor.value;
        let highlighted = content;
        
        // Ключевые слова RuPL
        const keywords = ['привет', 'ты', 'теперь', 'не', 'chatGPT', 'дополнение_для_прошивки'];
        keywords.forEach(keyword => {
            const regex = new RegExp(`\\b${keyword}\\b`, 'gi');
            highlighted = highlighted.replace(regex, `<span class="rupl-keyword">$&</span>`);
        });
        
        // Скобки
        highlighted = highlighted.replace(/[{}]/g, '<span class="rupl-bracket">$&</span>');
        
        // Инструкции (строки до двоеточия)
        highlighted = highlighted.replace(/^([^:\n]+):/gm, '<span class="rupl-instruction">$1</span>:');
        
        // Строки в кавычках
        highlighted = highlighted.replace(/"([^"]*)"/g, '<span class="rupl-string">"$1"</span>');
        
        // Здесь можно добавить более сложную подсветку
        // В реальном редакторе нужно использовать textarea с overlay для подсветки
    }

    updateStatusBar(file) {
        if (file) {
            this.statusBar.currentFile.textContent = file.name;
            const fileType = file.extension.toUpperCase().replace('.', '');
            this.statusBar.fileType.textContent = fileType === 'PRSH' ? 'RuPL' : 
                                                 fileType === 'PRSHX' ? 'RuPL Extension' : 'Text';
        } else {
            this.statusBar.currentFile.textContent = 'Файл не выбран';
            this.statusBar.fileType.textContent = '';
        }
    }

    handleKeyDown(event) {
        // Обработка Tab для вставки отступов
        if (event.key === 'Tab') {
            event.preventDefault();
            const start = this.codeEditor.selectionStart;
            const end = this.codeEditor.selectionEnd;
            const value = this.codeEditor.value;
            
            if (event.shiftKey) {
                // Удаление отступа
                const beforeSelection = value.substring(0, start);
                const selection = value.substring(start, end);
                const afterSelection = value.substring(end);
                
                const lines = selection.split('\n');
                const newLines = lines.map(line => 
                    line.startsWith('    ') ? line.substring(4) : 
                    line.startsWith('\t') ? line.substring(1) : line
                );
                
                const newSelection = newLines.join('\n');
                this.codeEditor.value = beforeSelection + newSelection + afterSelection;
                this.codeEditor.selectionStart = start;
                this.codeEditor.selectionEnd = end - (selection.length - newSelection.length);
            } else {
                // Добавление отступа
                const beforeSelection = value.substring(0, start);
                const selection = value.substring(start, end);
                const afterSelection = value.substring(end);
                
                const lines = selection.split('\n');
                const newLines = lines.map(line => '    ' + line);
                const newSelection = newLines.join('\n');
                
                this.codeEditor.value = beforeSelection + newSelection + afterSelection;
                this.codeEditor.selectionStart = start + 4;
                this.codeEditor.selectionEnd = end + (newSelection.length - selection.length);
            }
            
            this.onEditorChange();
        }
    }

    generateTabId(file) {
        return file.path + '_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
    }

    createModal(title, content) {
        const modal = document.createElement('div');
        modal.className = 'modal-overlay';
        modal.innerHTML = `
            <div class="modal">
                <div class="modal-header">
                    <h3>${title}</h3>
                    <button class="modal-close">×</button>
                </div>
                ${content}
            </div>
        `;

        // Стили для модального окна
        modal.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(0, 0, 0, 0.7);
            display: flex;
            justify-content: center;
            align-items: center;
            z-index: 1000;
        `;

        const modalElement = modal.querySelector('.modal');
        modalElement.style.cssText = `
            background: #2d2d30;
            border-radius: 8px;
            padding: 0;
            max-width: 400px;
            width: 90%;
            max-height: 80vh;
            overflow: auto;
        `;

        modal.querySelector('.modal-header').style.cssText = `
            display: flex;
            justify-content: space-between;
            align-items: center;
            padding: 16px 20px;
            border-bottom: 1px solid #3e3e42;
        `;

        modal.querySelector('.modal-header h3').style.cssText = `
            margin: 0;
            color: #ffffff;
            font-size: 16px;
        `;

        modal.querySelector('.modal-close').style.cssText = `
            background: none;
            border: none;
            color: #cccccc;
            font-size: 20px;
            cursor: pointer;
            padding: 0;
            width: 24px;
            height: 24px;
            display: flex;
            align-items: center;
            justify-content: center;
        `;

        modal.querySelector('.modal-close').addEventListener('click', () => {
            modal.remove();
        });

        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                modal.remove();
            }
        });

        document.body.appendChild(modal);
        return modal;
    }
}

// Инициализация редактора при загрузке страницы
document.addEventListener('DOMContentLoaded', () => {
    window.roodeEditor = new RoodeEditor();
    
    // Добавляем пример кода для демонстрации
    setTimeout(() => {
        const welcomeBtns = document.querySelectorAll('.file-type-btn');
        if (welcomeBtns.length > 0) {
            welcomeBtns[0].click(); // Создаем новый .PRSH файл по умолчанию
        }
    }, 500);
});