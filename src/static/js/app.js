document.addEventListener("DOMContentLoaded", () => {
    // 1. Current Date
    const dateEl = document.getElementById('current-date');
    if (dateEl) {
        dateEl.textContent = new Date().toLocaleDateString('en-US', { 
            weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' 
        });
    }

    // 2. Mode Toggling
    const btnLecture = document.getElementById('btn-lecture-mode');
    const btnCoord = document.getElementById('btn-coord-mode');
    
    // Select all mode-specific elements
    const lectureEls = document.querySelectorAll('.mode-lecture');
    const coordEls = document.querySelectorAll('.mode-coord');

    const setMode = (mode) => {
        if (mode === 'lecture') {
            // Update Buttons logic
            btnLecture.classList.add('bg-white', 'text-indigo-700', 'shadow', 'border', 'border-slate-200/50');
            btnLecture.classList.remove('text-slate-500', 'hover:text-slate-700', 'border-transparent');
            
            btnCoord.classList.remove('bg-white', 'text-indigo-700', 'shadow', 'border', 'border-slate-200/50');
            btnCoord.classList.add('text-slate-500', 'hover:text-slate-700', 'border-transparent');
            
            // Show Lecture, Hide Coord
            lectureEls.forEach(el => el.classList.remove('hidden'));
            coordEls.forEach(el => el.classList.add('hidden'));
            
        } else {
            // Update Buttons logic
            btnCoord.classList.add('bg-white', 'text-indigo-700', 'shadow', 'border', 'border-slate-200/50');
            btnCoord.classList.remove('text-slate-500', 'hover:text-slate-700', 'border-transparent');
            
            btnLecture.classList.remove('bg-white', 'text-indigo-700', 'shadow', 'border', 'border-slate-200/50');
            btnLecture.classList.add('text-slate-500', 'hover:text-slate-700', 'border-transparent');
            
            // Show Coord, Hide Lecture
            coordEls.forEach(el => el.classList.remove('hidden'));
            lectureEls.forEach(el => el.classList.add('hidden'));
            
            loadSavedBoeAnalysis();
        }
    };

    if (btnLecture && btnCoord) {
        btnLecture.addEventListener('click', () => setMode('lecture'));
        btnCoord.addEventListener('click', () => setMode('coord'));
    }

    // 3. Accordion Interactivity
    const accordions = document.querySelectorAll('.accordion-header');
    accordions.forEach(acc => {
        acc.addEventListener('click', () => {
            const content = acc.nextElementSibling;
            const icon = acc.querySelector('.chevron-icon');
            
            if (content.classList.contains('hidden')) {
                // Open it
                content.classList.remove('hidden');
                icon.style.transform = 'rotate(180deg)';
                // Ensure bg changes to open state
                acc.classList.add('bg-slate-50');
                if (content.querySelector('#boeChart') && boeAnalysisData) {
                    setTimeout(() => renderOverallBoeAnalysis(), 0);
                }
            } else {
                // Close it
                content.classList.add('hidden');
                icon.style.transform = 'rotate(0deg)';
                acc.classList.remove('bg-slate-50');
            }
        });
    });

    // 4. Drag & Drop interactions for drop-zones
    const dropZones = document.querySelectorAll('.drop-zone');
    dropZones.forEach(zone => {
        // Prevent default browser behavior
        ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
            zone.addEventListener(eventName, preventDefaults, false);
        });

        // Add visual cues
        ['dragenter', 'dragover'].forEach(eventName => {
            zone.addEventListener(eventName, () => zone.classList.add('dragover'), false);
        });
        
        ['dragleave', 'drop'].forEach(eventName => {
            zone.addEventListener(eventName, () => zone.classList.remove('dragover'), false);
        });

        // Handle File Drop
        zone.addEventListener('drop', (e) => {
            const dt = e.dataTransfer;
            const files = dt.files;
            handleFiles(files, zone);
        });

        // Handle Click Upload Simulation
        zone.addEventListener('click', () => {
            // Here you would hook into an actual <input type="file"> 
            // Mocking for development skeleton
            alert("File dialogue trigger mock.\nThis will open file browser in final version.");
        });
    });

    function preventDefaults (e) {
        e.preventDefault();
        e.stopPropagation();
    }

    function handleFiles(files, dropzoneElement) {
        const file = files[0];
        if(!file) return;

        // Visual feedback mock
        const prevHtml = dropzoneElement.innerHTML;
        dropzoneElement.innerHTML = `<i class="fa-solid fa-spinner fa-spin text-3xl mb-3"></i><p class="font-bold">Uploading ${file.name}...</p>`;
        
        setTimeout(() => {
            dropzoneElement.innerHTML = `<i class="fa-solid fa-check-circle text-emerald-500 text-3xl mb-3"></i><p class="font-bold text-emerald-700">Processed ${file.name}</p><p class="text-xs mt-1">Ready for next steps.</p>`;
        }, 1500);
    }

    // 5. BOE Analytics
    const boeDropzone = document.getElementById('boe-multi-dropzone');
    const boeFileInput = document.getElementById('boe-file-input');
    const boeGroupSelector = document.getElementById('boe-group-selector');
    const boeCurrentFileName = document.getElementById('boe-current-file-name');
    const boeGroupSelect = document.getElementById('boe-group-select');
    const boeConfirmBtn = document.getElementById('boe-confirm-group-btn');
    const boeFilesContainer = document.getElementById('boe-files-container');
    const boeFilesTbody = document.getElementById('boe-files-tbody');
    const boeProcessBtn = document.getElementById('boe-process-btn');
    const boeSummaryCards = document.getElementById('boe-summary-cards');
    const boeChartCanvas = document.getElementById('boeChart');
    const boeChartPlaceholder = document.getElementById('boeChartPlaceholder');
    const boeDetailModal = document.getElementById('boe-detail-modal');
    const boeDetailModalContent = document.getElementById('boe-detail-modal-content');
    const boeDetailTitle = document.getElementById('boe-detail-title');
    const boeDetailSubtitle = document.getElementById('boe-detail-subtitle');
    const boeDetailSummary = document.getElementById('boe-detail-summary');
    const boeDetailAssessments = document.getElementById('boe-detail-assessments');
    const boeDetailChartCanvas = document.getElementById('boeDetailChart');
    const btnCloseBoeDetailModal = document.getElementById('btn-close-boe-detail-modal');

    let chartInstance = null;
    let boeDetailChartInstance = null;
    let pendingBoeFiles = [];
    let confirmedBoeFiles = [];
    let boeAnalysisData = null;

    const boeChartColors = {
        background: [
            'rgba(99, 102, 241, 0.72)',
            'rgba(59, 130, 246, 0.72)',
            'rgba(16, 185, 129, 0.72)',
            'rgba(245, 158, 11, 0.72)',
            'rgba(239, 68, 68, 0.72)'
        ],
        border: [
            'rgb(99, 102, 241)',
            'rgb(59, 130, 246)',
            'rgb(16, 185, 129)',
            'rgb(245, 158, 11)',
            'rgb(239, 68, 68)'
        ]
    };

    function normalizeBoeKey(value) {
        return String(value || '').toLowerCase().replace(/[^a-z0-9]+/g, '');
    }

    function getBoeLecturerOptions() {
        const seen = new Set();
        const options = [];

        if (typeof staffRows === 'undefined' || !Array.isArray(staffRows)) {
            return options;
        }

        staffRows.forEach(row => {
            const name = String(row?.name || '').trim();
            const group = String(row?.group || '').trim();
            const schedule = String(row?.schedule || '').trim();
            if (!name && !group) return;

            const value = group && name ? `${group} - ${name}` : (group || name);
            const key = normalizeBoeKey(value);
            if (!key || seen.has(key)) return;
            seen.add(key);
            options.push({ value, label: value, group, name, schedule });
        });

        return options;
    }

    function inferBoeAssignmentFromFilename(filename) {
        const normalizedFilename = normalizeBoeKey(filename);
        const options = getBoeLecturerOptions();
        const matches = options.filter(option => {
            const groupKey = normalizeBoeKey(option.group);
            return groupKey && normalizedFilename.includes(groupKey);
        });
        return matches.length === 1 ? matches[0].value : '';
    }

    function getBoeGroupAnalysis(groupLabel) {
        if (!boeAnalysisData || !Array.isArray(boeAnalysisData.groups)) return null;
        return boeAnalysisData.groups.find(group => group.assignment_label === groupLabel) || null;
    }

    function resetBoeAnalysisView() {
        boeAnalysisData = null;
        if (chartInstance) {
            chartInstance.destroy();
            chartInstance = null;
        }
        if (boeChartPlaceholder) {
            boeChartPlaceholder.style.display = 'flex';
        }
        if (boeSummaryCards) {
            boeSummaryCards.innerHTML = '';
            boeSummaryCards.classList.add('hidden');
        }
    }

    function renderBoeSummaryCards(summary) {
        if (!boeSummaryCards) return;
        if (!summary) {
            boeSummaryCards.innerHTML = '';
            boeSummaryCards.classList.add('hidden');
            return;
        }

        boeSummaryCards.innerHTML = `
            <div class="bg-white border border-slate-200 rounded-xl p-4">
                <div class="text-xs font-bold uppercase tracking-wide text-slate-500 mb-1">Students</div>
                <div class="text-2xl font-bold text-slate-900">${summary.student_count}</div>
            </div>
            <div class="bg-white border border-slate-200 rounded-xl p-4">
                <div class="text-xs font-bold uppercase tracking-wide text-slate-500 mb-1">Average Mark</div>
                <div class="text-2xl font-bold text-slate-900">${summary.average_mark}</div>
            </div>
            <div class="bg-white border border-slate-200 rounded-xl p-4">
                <div class="text-xs font-bold uppercase tracking-wide text-slate-500 mb-1">Pass Rate</div>
                <div class="text-2xl font-bold text-emerald-600">${summary.pass_rate}%</div>
            </div>
            <div class="bg-white border border-slate-200 rounded-xl p-4">
                <div class="text-xs font-bold uppercase tracking-wide text-slate-500 mb-1">Fail Rate</div>
                <div class="text-2xl font-bold text-rose-600">${summary.fail_rate}%</div>
            </div>
        `;
        boeSummaryCards.classList.remove('hidden');
    }

    function renderDistributionChart(canvas, currentChart, summary, titleText) {
        if (!canvas) return currentChart;

        if (currentChart) {
            currentChart.destroy();
        }

        if (!summary) {
            return null;
        }

        return new Chart(canvas.getContext('2d'), {
            type: 'bar',
            data: {
                labels: summary.labels,
                datasets: [{
                    label: titleText,
                    data: summary.data,
                    backgroundColor: boeChartColors.background,
                    borderColor: boeChartColors.border,
                    borderWidth: 1,
                    borderRadius: 6
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: { precision: 0 }
                    }
                }
            }
        });
    }

    function renderOverallBoeAnalysis() {
        const summary = boeAnalysisData ? boeAnalysisData.overall : null;
        renderBoeSummaryCards(summary);

        if (!summary) {
            resetBoeAnalysisView();
            return;
        }

        if (boeChartPlaceholder) {
            boeChartPlaceholder.style.display = 'none';
        }
        chartInstance = renderDistributionChart(boeChartCanvas, chartInstance, summary, 'Student Grade Distribution');
    }

    function openBoeDetailModal(groupAnalysis) {
        if (!groupAnalysis || !boeDetailModal) return;

        if (boeDetailTitle) boeDetailTitle.textContent = groupAnalysis.assignment_label;
        if (boeDetailSubtitle) boeDetailSubtitle.textContent = `${groupAnalysis.filename} • ${groupAnalysis.student_count} students`;

        if (boeDetailSummary) {
            boeDetailSummary.innerHTML = `
                <div class="bg-slate-50 border border-slate-200 rounded-xl p-4">
                    <div class="text-xs font-bold uppercase tracking-wide text-slate-500 mb-1">Average</div>
                    <div class="text-xl font-bold text-slate-900">${groupAnalysis.average_mark}</div>
                </div>
                <div class="bg-slate-50 border border-slate-200 rounded-xl p-4">
                    <div class="text-xs font-bold uppercase tracking-wide text-slate-500 mb-1">Pass Rate</div>
                    <div class="text-xl font-bold text-emerald-600">${groupAnalysis.pass_rate}%</div>
                </div>
                <div class="bg-slate-50 border border-slate-200 rounded-xl p-4">
                    <div class="text-xs font-bold uppercase tracking-wide text-slate-500 mb-1">Highest</div>
                    <div class="text-xl font-bold text-slate-900">${groupAnalysis.highest_mark}</div>
                </div>
                <div class="bg-slate-50 border border-slate-200 rounded-xl p-4">
                    <div class="text-xs font-bold uppercase tracking-wide text-slate-500 mb-1">Lowest</div>
                    <div class="text-xl font-bold text-slate-900">${groupAnalysis.lowest_mark}</div>
                </div>
            `;
        }

        if (boeDetailAssessments) {
            boeDetailAssessments.innerHTML = (groupAnalysis.assessment_averages || []).map(item => `
                <div class="bg-white border border-slate-200 rounded-xl p-4">
                    <div class="text-xs font-bold uppercase tracking-wide text-slate-500 mb-1">${item.label}</div>
                    <div class="text-lg font-bold text-slate-900">${item.average}</div>
                </div>
            `).join('') || `<div class="text-sm text-slate-500">No assessment averages found.</div>`;
        }

        boeDetailChartInstance = renderDistributionChart(
            boeDetailChartCanvas,
            boeDetailChartInstance,
            groupAnalysis,
            `Distribution for ${groupAnalysis.assignment_label}`
        );

        boeDetailModal.classList.remove('hidden');
        setTimeout(() => {
            boeDetailModal.classList.remove('opacity-0');
            if (boeDetailModalContent) boeDetailModalContent.classList.remove('scale-95');
        }, 10);
    }

    function closeBoeDetailModal() {
        if (!boeDetailModal) return;
        boeDetailModal.classList.add('opacity-0');
        if (boeDetailModalContent) boeDetailModalContent.classList.add('scale-95');
        setTimeout(() => {
            boeDetailModal.classList.add('hidden');
        }, 300);
    }

    function syncBoeGroupOptions(selectedValue = '') {
        if (!boeGroupSelect) return;

        const options = getBoeLecturerOptions();
        const placeholderText = options.length > 0
            ? 'Select from Coordination lecturers...'
            : 'No Coordination lecturers found yet';

        boeGroupSelect.innerHTML = `
            <option value="" disabled ${selectedValue ? '' : 'selected'}>${placeholderText}</option>
            ${options.map(option => `<option value="${option.value}">${option.label}</option>`).join('')}
        `;

        boeGroupSelect.disabled = options.length === 0;
        if (boeConfirmBtn) {
            boeConfirmBtn.disabled = options.length === 0;
            boeConfirmBtn.classList.toggle('opacity-50', options.length === 0);
            boeConfirmBtn.classList.toggle('cursor-not-allowed', options.length === 0);
        }

        if (selectedValue && options.some(option => option.value === selectedValue)) {
            boeGroupSelect.value = selectedValue;
        } else {
            boeGroupSelect.value = '';
        }
    }

    function addPendingBoeFiles(files) {
        const validFiles = Array.from(files || []).filter(file => file && file.name);
        if (validFiles.length === 0) return;
        pendingBoeFiles.push(...validFiles);
        showNextPendingFile();
    }

    if (boeDropzone) {
        ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(evt => {
            boeDropzone.addEventListener(evt, e => { e.preventDefault(); e.stopPropagation(); });
        });

        ['dragenter', 'dragover'].forEach(evt => boeDropzone.addEventListener(evt, () => boeDropzone.classList.add('border-cyan-500', 'bg-cyan-100')));
        ['dragleave', 'drop'].forEach(evt => boeDropzone.addEventListener(evt, () => boeDropzone.classList.remove('border-cyan-500', 'bg-cyan-100')));

        boeDropzone.addEventListener('drop', e => addPendingBoeFiles(e.dataTransfer.files));
        boeDropzone.addEventListener('click', () => {
            if (boeFileInput) boeFileInput.click();
        });
    }

    if (boeFileInput) {
        boeFileInput.addEventListener('change', () => {
            addPendingBoeFiles(boeFileInput.files);
            boeFileInput.value = '';
        });
    }

    function showNextPendingFile() {
        if (pendingBoeFiles.length > 0) {
            const currentFile = pendingBoeFiles[0];
            boeCurrentFileName.textContent = currentFile.name;
            syncBoeGroupOptions(inferBoeAssignmentFromFilename(currentFile.name));
            boeGroupSelector.classList.remove('hidden');
        } else {
            boeGroupSelector.classList.add('hidden');
            renderBoeTable();
        }
    }

    if (boeConfirmBtn) {
        boeConfirmBtn.addEventListener('click', () => {
            const selectedGroup = boeGroupSelect.value;
            if (!selectedGroup) {
                alert("Please select a lecture or group first.");
                return;
            }
            const currentFile = pendingBoeFiles.shift();
            confirmedBoeFiles.push({ file: currentFile, group: selectedGroup });
            resetBoeAnalysisView();
            showNextPendingFile();
        });
    }

    function renderBoeTable() {
        if (!boeFilesTbody || !boeFilesContainer) return;

        if (confirmedBoeFiles.length > 0) {
            boeFilesContainer.classList.remove('hidden');
            boeFilesTbody.innerHTML = '';
            confirmedBoeFiles.forEach((item, index) => {
                const analysis = getBoeGroupAnalysis(item.group);
                const tr = document.createElement('tr');
                tr.innerHTML = `
                    <td class="px-4 py-3 text-slate-800 font-medium whitespace-nowrap overflow-hidden text-ellipsis max-w-[200px]" title="${item.file.name}">
                        <i class="fa-solid fa-file-excel text-emerald-500 mr-2"></i> ${item.file.name}
                    </td>
                    <td class="px-4 py-3">
                        <span class="bg-cyan-100 text-cyan-800 px-2.5 py-1 rounded border border-cyan-200 text-xs font-bold tracking-wide">${item.group}</span>
                    </td>
                    <td class="px-4 py-3 text-right">
                        <div class="inline-flex items-center gap-2">
                            ${analysis ? `<button class="text-cyan-700 hover:text-cyan-900 bg-cyan-50 hover:bg-cyan-100 border border-cyan-200 w-8 h-8 rounded transition" onclick="openBoeGroupAnalysis(decodeURIComponent('${encodeURIComponent(item.group)}'))" title="View distribution"><i class="fa-solid fa-chart-column text-xs"></i></button>` : ''}
                            <button class="text-red-400 hover:text-red-600 bg-red-50 hover:bg-red-100 w-8 h-8 rounded transition" onclick="removeBoeFile(${index})" title="Remove file">
                                <i class="fa-solid fa-trash-can"></i>
                            </button>
                        </div>
                    </td>
                `;
                boeFilesTbody.appendChild(tr);
            });
        } else {
            boeFilesContainer.classList.add('hidden');
        }
    }

    window.removeBoeFile = function(index) {
        confirmedBoeFiles.splice(index, 1);
        resetBoeAnalysisView();
        renderBoeTable();
    };

    window.openBoeGroupAnalysis = function(groupLabel) {
        const analysis = getBoeGroupAnalysis(groupLabel);
        if (analysis) {
            openBoeDetailModal(analysis);
        }
    };

    if (btnCloseBoeDetailModal) btnCloseBoeDetailModal.addEventListener('click', closeBoeDetailModal);
    if (boeDetailModal) {
        boeDetailModal.addEventListener('click', (event) => {
            if (event.target === boeDetailModal) closeBoeDetailModal();
        });
    }

    function loadSavedBoeAnalysis(subjectCode) {
        const { year, block } = getCurrentSubjectContext();
        const code = subjectCode || getCurrentSubjectContext().code;
        if (!code) {
            confirmedBoeFiles = [];
            resetBoeAnalysisView();
            renderBoeTable();
            return;
        }

        fetch(`/api/boe?year=${encodeURIComponent(year)}&block=${encodeURIComponent(block)}&subject_code=${encodeURIComponent(code)}`)
            .then(res => res.json())
            .then(data => {
                boeAnalysisData = data && data.overall ? data : null;
                if (boeAnalysisData && Array.isArray(boeAnalysisData.files)) {
                    confirmedBoeFiles = boeAnalysisData.files.map(item => ({
                        file: { name: item.filename },
                        group: item.assignment_label
                    }));
                } else {
                    confirmedBoeFiles = [];
                }
                renderOverallBoeAnalysis();
                renderBoeTable();
            })
            .catch(err => {
                console.error("Error fetching BOE:", err);
                confirmedBoeFiles = [];
                resetBoeAnalysisView();
                renderBoeTable();
            });
    }

    if (boeProcessBtn) {
        boeProcessBtn.addEventListener('click', () => {
            if (confirmedBoeFiles.length === 0) {
                alert("Upload and assign spreadsheet files first.");
                return;
            }

            const actualFiles = confirmedBoeFiles.filter(item => item.file instanceof File);

            const btn = boeProcessBtn;
            const originalLabel = btn.innerHTML;
            btn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Analysing BOE Data...`;
            btn.disabled = true;
            btn.classList.add('opacity-75', 'cursor-not-allowed');

            const context = getCurrentSubjectContext();
            const formData = new FormData();
            const assignments = [];

            actualFiles.forEach(item => {
                formData.append('files', item.file, item.file.name);
                assignments.push({
                    filename: item.file.name,
                    assignment_label: item.group
                });
            });

            formData.append('assignments', JSON.stringify(assignments));
            formData.append('year', context.year);
            formData.append('block', context.block);
            formData.append('subject_code', context.code);

            fetch('/api/boe/analyze', {
                method: 'POST',
                body: formData
            })
            .then(res => res.json())
            .then(data => {
                if (data.detail) {
                    throw new Error(data.detail);
                }
                boeAnalysisData = data;
                renderOverallBoeAnalysis();
                renderBoeTable();
            })
            .catch(err => {
                console.error(err);
                alert(`Failed to analyse BOE spreadsheets. ${err.message || ''}`.trim());
            })
            .finally(() => {
                btn.innerHTML = originalLabel;
                btn.disabled = false;
                btn.classList.remove('opacity-75', 'cursor-not-allowed');
            });
        });
    }

    // 6. Dynamic Backend API Connections
    
    // Fetch and render Tasks
    fetch('/api/tasks')
        .then(res => res.json())
        .then(data => {
            const container = document.getElementById('tasks-container');
            if (container && data.tasks) {
                container.innerHTML = '';
                data.tasks.forEach(task => {
                    const colorClass = task.type === 'Administrative' ? 'orange' : 'blue';
                    const html = `
                    <div class="bg-white border border-slate-200 p-4 rounded-xl shadow-sm hover:shadow-md transition group relative pr-10 border-l-4 border-l-${colorClass}-500">
                        <div class="text-xs font-bold text-${colorClass}-600 tracking-wider uppercase mb-1 flex items-center gap-1">
                            <i class="fa-regular fa-clock"></i> ${task.week}
                        </div>
                        <p class="text-sm text-slate-900 font-semibold mb-1">${task.title}</p>
                        <p class="text-xs text-slate-500">${task.desc}</p>
                        <button class="absolute top-1/2 -translate-y-1/2 right-3 w-6 h-6 rounded-full border border-slate-300 text-transparent hover:text-white hover:bg-emerald-500 hover:border-emerald-500 transition-all flex items-center justify-center" title="Mark as Done">
                            <i class="fa-solid fa-check text-xs"></i>
                        </button>
                    </div>`;
                    container.innerHTML += html;
                });
            }
        }).catch(err => console.error("Error fetching tasks:", err));

    // Fetch and render Emails
    fetch('/api/emails')
        .then(res => res.json())
        .then(data => {
            const lectureContainer = document.getElementById('lecture-emails-container');
            const coordContainer = document.getElementById('coord-emails-container');
            
            if(data.templates) {
                if(lectureContainer) lectureContainer.innerHTML = '';
                if(coordContainer) coordContainer.innerHTML = '';
                
                data.templates.forEach(tpl => {
                    // Safe basic string escape for JS template literals
                    const safeTitle = tpl.title.replace(/'/g, "\\'").replace(/"/g, "&quot;");
                    const html = `
                    <button class="w-full flex items-center justify-between p-4 bg-slate-50 hover:bg-indigo-50 border border-slate-200 hover:border-indigo-200 rounded-xl text-left transition group/btn" onclick="alert('Viewing template: ${safeTitle}')">
                        <div class="flex items-center gap-3">
                            <i class="fa-regular fa-envelope text-indigo-500 bg-white p-2 border border-slate-200 rounded-full"></i>
                            <div>
                                <p class="font-semibold text-slate-800">${tpl.title.replace(/#/g, '')}</p>
                                <p class="text-xs text-slate-500">${tpl.category} Template</p>
                            </div>
                        </div>
                        <i class="fa-solid fa-arrow-right text-slate-300 group-hover/btn:text-indigo-500 transition"></i>
                    </button>`;
                    
                    if(tpl.title.toLowerCase().includes('moderation') || tpl.title.toLowerCase().includes('boe') || tpl.title.toLowerCase().includes('colleagues')) {
                        if(coordContainer) coordContainer.innerHTML += html;
                    } else {
                        if(lectureContainer) lectureContainer.innerHTML += html;
                    }
                });
            }
        }).catch(err => console.error("Error fetching emails:", err));

    // 7. Add Subject Modal Logic
    const btnAddSubject = document.getElementById('btn-add-subject');
    const modalAddSubject = document.getElementById('add-subject-modal');
    const modalContent = document.getElementById('add-subject-modal-content');
    const btnCloseModal = document.getElementById('btn-close-subject-modal');
    const btnCancelSubject = document.getElementById('btn-cancel-subject');
    const btnCreateSubject = document.getElementById('btn-create-subject');
    const centerSubjectCode = document.getElementById('center-subject-code');
    const centerSubjectTitle = document.getElementById('center-subject-title');
    
    const inputCode = document.getElementById('modal-subject-code');
    const inputName = document.getElementById('modal-subject-name');
    const activeSubjectsList = document.getElementById('active-subjects-list');

    function openModal() {
        if(!modalAddSubject) return;
        modalAddSubject.classList.remove('hidden');
        // Small delay to allow display:block to apply before animating opacity/transform
        setTimeout(() => {
            modalAddSubject.classList.remove('opacity-0');
            if(modalContent) modalContent.classList.remove('scale-95');
        }, 10);
        if(inputCode) inputCode.value = '';
        if(inputName) inputName.value = '';
    }

    function closeModal() {
        if(!modalAddSubject) return;
        modalAddSubject.classList.add('opacity-0');
        if(modalContent) modalContent.classList.add('scale-95');
        setTimeout(() => {
            modalAddSubject.classList.add('hidden');
        }, 300); // matches duration-300 class
    }

    if (btnAddSubject) btnAddSubject.addEventListener('click', openModal);
    if (btnCloseModal) btnCloseModal.addEventListener('click', closeModal);
    if (btnCancelSubject) btnCancelSubject.addEventListener('click', closeModal);

    // Close on clicking outside
    if (modalAddSubject) {
        modalAddSubject.addEventListener('click', (e) => {
            if (e.target === modalAddSubject) closeModal();
        });
    }

    const yearSelector = document.getElementById('year-selector');
    const blockSelector = document.getElementById('block-selector');

    // 7.1 Fetch Subjects from Backend
    function fetchSubjects() {
        if (!activeSubjectsList || !yearSelector || !blockSelector) return;
        
        const year = yearSelector.value;
        const block = blockSelector.value;
        
        // Show loading state conditionally? Optional.
        activeSubjectsList.innerHTML = `<p class="text-xs text-slate-400 p-2">Loading subjects...</p>`;
        
        fetch(`/api/subjects?year=${year}&block=${block}`)
            .then(res => res.json())
            .then(data => {
                activeSubjectsList.innerHTML = ''; // clear
                if(!data.subjects || data.subjects.length === 0) {
                    activeSubjectsList.innerHTML = `<p class="text-xs text-slate-400 text-center p-4"><i class="fa-solid fa-folder-open mb-2 text-lg"></i><br>No subjects found<br>for ${year} ${block.replace('_', ' ')}</p>`;
                    resetCoordinationState();
                    loadSavedBoeAnalysis('');
                    return;
                }
                
                data.subjects.forEach((subj, index) => {
                    // Make the very first subject generated be the "active" one default if desired
                    const isActive = index === 0;
                    
                    let activeClasses = isActive 
                        ? 'bg-indigo-50 border-indigo-100 text-indigo-800 font-semibold shadow-sm' 
                        : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 border-transparent font-medium transition';
                        
                    let dotClass = isActive ? 'bg-indigo-500' : 'bg-slate-300 group-hover:bg-indigo-400 transition';
                    let chevronHtml = isActive ? '<i class="fa-solid fa-chevron-right text-xs opacity-50 chevron-indicator"></i>' : '';

                    const newSubjectHtml = `
                        <a href="#" class="subject-card group flex items-center justify-between px-3 py-2.5 rounded-lg border ${activeClasses} text-sm">
                            <div class="flex items-center gap-3">
                                <div class="w-2 h-2 rounded-full ${dotClass}"></div>
                                <span class="subject-title">${subj.code} - ${subj.name}</span>
                            </div>
                            ${chevronHtml}
                        </a>
                    `;
                    activeSubjectsList.insertAdjacentHTML('beforeend', newSubjectHtml);
                    
                    if(isActive) {
                         if(centerSubjectCode) centerSubjectCode.textContent = subj.code;
                         if(centerSubjectTitle) centerSubjectTitle.textContent = subj.name;
                         loadCoordinationData(subj.code);
                         loadSavedBoeAnalysis(subj.code);
                    }
                });
            })
            .catch(err => {
                console.error("Failed to load subjects", err);
                activeSubjectsList.innerHTML = `<p class="text-xs text-red-400 p-2">Error loading subjects.</p>`;
            });
    }

    if(yearSelector) yearSelector.addEventListener('change', fetchSubjects);
    if(blockSelector) blockSelector.addEventListener('change', fetchSubjects);
    
    // Load immediately on start
    fetchSubjects();

    if (btnCreateSubject) {
        btnCreateSubject.addEventListener('click', () => {
            const code = inputCode ? inputCode.value.trim() : '';
            const name = inputName ? inputName.value.trim() : '';

            if (!code || !name) {
                alert("Please provide both Subject Code and Name.");
                return;
            }

            const year = yearSelector ? yearSelector.value : "2026";
            const block = blockSelector ? blockSelector.value : "Block_1";

            fetch('/api/subjects', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ code: code, name: name, year: year, block: block })
            })
            .then(res => res.json())
            .then(data => {
                if(data.status === "success") {
                    closeModal();
                    alert(`Subject ${code} created successfully!`);
                    fetchSubjects(); // reload sidebar immediately
                } else {
                    alert("Error creating subject: " + (data.detail || "Unknown error"));
                }
            })
            .catch(err => {
                console.error(err);
                alert("Failed to communicate with server.");
            });
            // Visual feedback confirmation
            setTimeout(() => {
                alert(`Subject ${code} created. You can now select it!`);
            }, 350);
        });
    }
    
    // 7.2 Process Staff Text with Ollama
    const btnProcessStaff = document.getElementById('btn-process-staff');
    const btnAddStaffRow = document.getElementById('btn-add-staff-row');
    const btnDownloadStaffCsv = document.getElementById('btn-download-staff-csv');
    const btnToggleStaffInput = document.getElementById('btn-toggle-staff-input');
    const staffPasteArea = document.getElementById('staff-paste-area');
    const staffInputBody = document.getElementById('staff-input-body');
    const staffTableContainer = document.getElementById('staff-table-container');
    const staffTbody = document.getElementById('staff-tbody');
    const statusOptions = [
        { value: 'check', label: 'Check' },
        { value: 'eval', label: 'Eval' },
        { value: 'done', label: 'Done' }
    ];
    let staffRows = [];
    let nextStaffRowId = 1;
    let staffInputCollapsed = false;
    let coordinationSaveTimer = null;
    let isLoadingCoordination = false;

    function escapeHtml(value) {
        return String(value ?? '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function detectCampus(value) {
        const text = String(value || '');
        if (/mel|melbourne/i.test(text)) return 'MEL';
        if (/syd|sydney/i.test(text)) return 'SYD';
        return '';
    }

    function formatGroupWithCampus(group, schedule) {
        const groupText = String(group || '').trim();
        const campus = detectCampus(groupText) || detectCampus(schedule);
        const baseGroup = groupText
            .replace(/\bmel(?:bourne)?\b/ig, '')
            .replace(/\bsyd(?:ney)?\b/ig, '')
            .replace(/\s+/g, ' ')
            .trim();

        if (baseGroup && campus) return `${baseGroup} ${campus}`;
        if (!baseGroup && campus) return campus;
        return baseGroup;
    }

    function getStatusClass(status) {
        const normalized = (status || 'check').toLowerCase();
        if (normalized === 'done') return 'status-done';
        if (normalized === 'eval') return 'status-eval';
        return 'status-check';
    }

    function normalizeStaffRow(staff = {}) {
        return {
            id: nextStaffRowId++,
            name: staff.name || '',
            group: formatGroupWithCampus(staff.group || '', staff.schedule || ''),
            email: staff.email || '',
            schedule: staff.schedule || '',
            phone: staff.phone || '',
            notes: staff.notes || '',
            status: ['check', 'eval', 'done'].includes((staff.status || '').toLowerCase())
                ? staff.status.toLowerCase()
                : 'check'
        };
    }

    function getCurrentSubjectContext() {
        const year = yearSelector ? yearSelector.value : '2026';
        const block = blockSelector ? blockSelector.value : 'Block_1';
        const code = centerSubjectCode ? centerSubjectCode.textContent.trim() : '';
        return { year, block, code };
    }

    function applyStaffInputVisibility() {
        if (staffInputBody) {
            staffInputBody.classList.toggle('hidden', staffInputCollapsed);
        }
        if (btnToggleStaffInput) {
            btnToggleStaffInput.textContent = staffInputCollapsed ? 'Show Paste Box' : 'Hide Paste Box';
        }
    }

    function syncStaffTableVisibility() {
        if (!staffTableContainer) return;
        staffTableContainer.classList.toggle('hidden', staffRows.length === 0);
    }

    function renderStaffTable() {
        if (!staffTbody) return;

        if (staffRows.length === 0) {
            staffTbody.innerHTML = '';
            syncStaffTableVisibility();
            syncBoeGroupOptions();
            return;
        }

        staffTbody.innerHTML = staffRows.map(staff => {
            const statusOptionsHtml = statusOptions.map(option => `
                <option value="${option.value}" ${staff.status === option.value ? 'selected' : ''}>${option.label}</option>
            `).join('');

            return `
                <tr class="align-top">
                    <td class="px-3 py-2"><input class="staff-cell-input" data-row-id="${staff.id}" data-field="name" value="${escapeHtml(staff.name)}" placeholder="Lecturer name"></td>
                    <td class="px-3 py-2"><input class="staff-cell-input" data-row-id="${staff.id}" data-field="group" value="${escapeHtml(staff.group)}" placeholder="Group 1 SYD"></td>
                    <td class="px-3 py-2"><input class="staff-cell-input" data-row-id="${staff.id}" data-field="email" value="${escapeHtml(staff.email)}" placeholder="name@aih.edu.au"></td>
                    <td class="px-3 py-2"><textarea class="staff-cell-textarea" data-row-id="${staff.id}" data-field="schedule" placeholder="Mon/Wed 8:30AM - 12:30PM SYD">${escapeHtml(staff.schedule)}</textarea></td>
                    <td class="px-3 py-2"><input class="staff-cell-input" data-row-id="${staff.id}" data-field="phone" value="${escapeHtml(staff.phone)}" placeholder="0400 000 000"></td>
                    <td class="px-3 py-2"><textarea class="staff-cell-textarea" data-row-id="${staff.id}" data-field="notes" placeholder="Add coordination notes">${escapeHtml(staff.notes)}</textarea></td>
                    <td class="px-3 py-2">
                        <select class="staff-status-select ${getStatusClass(staff.status)}" data-row-id="${staff.id}" data-field="status">
                            ${statusOptionsHtml}
                        </select>
                    </td>
                    <td class="px-3 py-2 text-right">
                        <button type="button" class="staff-row-remove" data-remove-row="${staff.id}" title="Remove lecturer">
                            <i class="fa-solid fa-trash-can"></i>
                        </button>
                    </td>
                </tr>
            `;
        }).join('');

        syncStaffTableVisibility();
        syncBoeGroupOptions(boeGroupSelect ? boeGroupSelect.value : '');
    }

    function downloadStaffCsv() {
        if (staffRows.length === 0) {
            alert("There are no staff rows to export yet.");
            return;
        }

        const headers = ['Name', 'Group', 'Email', 'Class Schedule', 'Phone', 'Notes', 'Status'];
        const lines = [
            headers.join(','),
            ...staffRows.map(row => [
                row.name,
                row.group,
                row.email,
                row.schedule,
                row.phone,
                row.notes,
                row.status
            ].map(value => `"${String(value || '').replace(/"/g, '""')}"`).join(','))
        ];

        const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = 'teaching-team.csv';
        document.body.appendChild(link);
        link.click();
        link.remove();
        URL.revokeObjectURL(url);
    }

    function buildCoordinationPayload() {
        return {
            staff: staffRows.map(({ id, ...rest }) => rest),
            paste_text: staffPasteArea ? staffPasteArea.value : '',
            input_collapsed: staffInputCollapsed
        };
    }

    function resetCoordinationState() {
        staffRows = [];
        staffInputCollapsed = false;
        if (staffPasteArea) staffPasteArea.value = '';
        renderStaffTable();
        applyStaffInputVisibility();
        syncBoeGroupOptions();
    }

    function saveCoordinationData(context = getCurrentSubjectContext(), payload = buildCoordinationPayload()) {
        const { year, block, code } = context;
        if (!code) return;

        fetch(`/api/subjects/${encodeURIComponent(code)}/coordination`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                year,
                block,
                ...payload
            })
        }).catch(err => console.error("Failed to save coordination data:", err));
    }

    function scheduleCoordinationSave() {
        if (isLoadingCoordination) return;
        clearTimeout(coordinationSaveTimer);
        const context = getCurrentSubjectContext();
        const payload = buildCoordinationPayload();
        coordinationSaveTimer = setTimeout(() => saveCoordinationData(context, payload), 350);
    }

    function loadCoordinationData(subjectCode) {
        const { year, block } = getCurrentSubjectContext();
        const code = subjectCode || getCurrentSubjectContext().code;
        if (!code) {
            resetCoordinationState();
            return;
        }

        isLoadingCoordination = true;
        fetch(`/api/subjects/${encodeURIComponent(code)}/coordination?year=${encodeURIComponent(year)}&block=${encodeURIComponent(block)}`)
            .then(res => res.json())
            .then(data => {
                staffRows = Array.isArray(data.staff) ? data.staff.map(item => normalizeStaffRow(item)) : [];
                staffInputCollapsed = Boolean(data.input_collapsed);
                if (staffPasteArea) {
                    staffPasteArea.value = data.paste_text || '';
                }
                renderStaffTable();
                applyStaffInputVisibility();
                syncBoeGroupOptions();
            })
            .catch(err => {
                console.error("Failed to load coordination data:", err);
                resetCoordinationState();
            })
            .finally(() => {
                isLoadingCoordination = false;
            });
    }

    if (staffTbody) {
        staffTbody.addEventListener('input', (event) => {
            const field = event.target.dataset.field;
            const rowId = Number(event.target.dataset.rowId);
            if (!field || !rowId) return;

            const row = staffRows.find(item => item.id === rowId);
            if (!row) return;

            row[field] = event.target.value;
            if (field === 'name' || field === 'group' || field === 'schedule') {
                syncBoeGroupOptions(boeGroupSelect ? boeGroupSelect.value : '');
            }
            scheduleCoordinationSave();
        });

        staffTbody.addEventListener('change', (event) => {
            const field = event.target.dataset.field;
            const rowId = Number(event.target.dataset.rowId);
            if (!field || !rowId) return;

            const row = staffRows.find(item => item.id === rowId);
            if (!row) return;

            row[field] = event.target.value;
            if (field === 'status') {
                event.target.classList.remove('status-check', 'status-eval', 'status-done');
                event.target.classList.add(getStatusClass(row.status));
            }
            if (field === 'name' || field === 'group' || field === 'schedule') {
                syncBoeGroupOptions(boeGroupSelect ? boeGroupSelect.value : '');
            }
            scheduleCoordinationSave();
        });

        staffTbody.addEventListener('click', (event) => {
            const removeButton = event.target.closest('[data-remove-row]');
            if (!removeButton) return;

            const rowId = Number(removeButton.dataset.removeRow);
            staffRows = staffRows.filter(item => item.id !== rowId);
            renderStaffTable();
            scheduleCoordinationSave();
        });
    }

    if (btnAddStaffRow) {
        btnAddStaffRow.addEventListener('click', () => {
            staffRows.push(normalizeStaffRow());
            renderStaffTable();
            scheduleCoordinationSave();
        });
    }

    if (btnDownloadStaffCsv) {
        btnDownloadStaffCsv.addEventListener('click', downloadStaffCsv);
    }

    if (btnToggleStaffInput) {
        btnToggleStaffInput.addEventListener('click', () => {
            staffInputCollapsed = !staffInputCollapsed;
            applyStaffInputVisibility();
            scheduleCoordinationSave();
        });
    }

    if (staffPasteArea) {
        staffPasteArea.addEventListener('input', scheduleCoordinationSave);
    }

    if (btnProcessStaff && staffPasteArea && staffTableContainer && staffTbody) {
        btnProcessStaff.addEventListener('click', () => {
            const rawText = staffPasteArea.value.trim();
            if(!rawText) {
                alert("Please paste the staff list text first.");
                return;
            }
            
            const originalBtnHTML = btnProcessStaff.innerHTML;
            btnProcessStaff.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Processing...';
            btnProcessStaff.disabled = true;
            
            fetch('/api/ollama/parse-staff', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ 
                    text: rawText, 
                    model: "qwen3:8b"
                })
            })
            .then(res => res.json())
            .then(data => {
                btnProcessStaff.innerHTML = originalBtnHTML;
                btnProcessStaff.disabled = false;
                
                if (data.status === "success" && Array.isArray(data.data)) {
                    if (data.data.length === 0) {
                        alert("Ollama couldn't find any staff mappings from the text.");
                        return;
                    }

                    staffRows = data.data.map(item => normalizeStaffRow(item));
                    renderStaffTable();
                    scheduleCoordinationSave();
                } else {
                    alert("Failure parsing staff: " + JSON.stringify(data));
                }
            })
            .catch(err => {
                console.error(err);
                alert("Failed to reach backend Ollama parser.");
                btnProcessStaff.innerHTML = originalBtnHTML;
                btnProcessStaff.disabled = false;
            });
        });
    }

    // 8. Selectable Subject Cards
    if (activeSubjectsList) {
        activeSubjectsList.addEventListener('click', (e) => {
            const card = e.target.closest('.subject-card');
            if (!card) return;
            e.preventDefault();

            // 1. Reset all cards to inactive state
            const allCards = activeSubjectsList.querySelectorAll('.subject-card');
            allCards.forEach(c => {
                // Remove active classes
                c.classList.remove('bg-indigo-50', 'border-indigo-100', 'text-indigo-800', 'font-semibold', 'shadow-sm');
                // Re-add inactive classes
                c.classList.add('text-slate-600', 'hover:bg-slate-50', 'hover:text-slate-900', 'border-transparent', 'font-medium', 'text-sm', 'transition');
                
                // Update indicator dot
                const dot = c.querySelector('.rounded-full');
                if(dot) {
                    dot.classList.remove('bg-indigo-500');
                    dot.classList.add('bg-slate-300');
                }
                
                // Remove chevron
                const chevron = c.querySelector('.chevron-indicator');
                if (chevron) chevron.remove();
            });

            // 2. Set clicked card to active state
            card.classList.remove('text-slate-600', 'hover:bg-slate-50', 'hover:text-slate-900', 'border-transparent', 'font-medium', 'text-sm', 'transition');
            card.classList.add('bg-indigo-50', 'border-indigo-100', 'text-indigo-800', 'font-semibold', 'shadow-sm');
            
            // Update dot
            const activeDot = card.querySelector('.rounded-full');
            if(activeDot) {
                activeDot.classList.remove('bg-slate-300');
                activeDot.classList.add('bg-indigo-500');
            }
            
            // Add chevron
            if (!card.querySelector('.chevron-indicator')) {
                card.insertAdjacentHTML('beforeend', '<i class="fa-solid fa-chevron-right text-xs opacity-50 chevron-indicator"></i>');
            }
            
            // (Optional) Update center header title based on subject text
            const titleSpan = card.querySelector('.subject-title');
            if(titleSpan) {
                const parts = titleSpan.textContent.split(' - ');
                if(parts.length === 2) {
                    if(centerSubjectCode) centerSubjectCode.textContent = parts[0];
                    if(centerSubjectTitle) centerSubjectTitle.textContent = parts[1];
                    loadCoordinationData(parts[0]);
                    loadSavedBoeAnalysis(parts[0]);
                }
            }
        });
    }

});
