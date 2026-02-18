document.addEventListener('DOMContentLoaded', () => {
    const billInput = document.getElementById('billTotal');
    const peopleInput = document.getElementById('numPeople');
    const tipDisplay = document.getElementById('totalTip');
    const perPersonDisplay = document.getElementById('totalPerPerson');

    let currentTipPercentage = 0.10;

    // History Logic
    const historyCard = document.getElementById('historyCard');
    const historyList = document.getElementById('historyList');
    const clearHistoryBtn = document.getElementById('clearHistoryBtn');

    let history = JSON.parse(localStorage.getItem('tipHistory') || '[]');

    function saveToHistory(bill, tip, total, people, percentage) {
        const entry = {
            id: Date.now(),
            bill,
            tip,
            total,
            people,
            percentage: (percentage * 100).toFixed(0) + '%',
            date: new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })
        };
        history.unshift(entry);
        if (history.length > 10) history.pop();
        localStorage.setItem('tipHistory', JSON.stringify(history));
        renderHistory();
    }

    function renderHistory() {
        if (history.length === 0) {
            historyCard.style.display = 'none';
            return;
        }
        historyCard.style.display = 'block';

        const formatter = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' });

        historyList.innerHTML = history.map(entry => `
            <div class="history-item">
                <div class="history-info">
                    <span class="history-bill">${formatter.format(entry.bill)} <small>(${entry.percentage})</small></span>
                    <span class="history-meta">${entry.date} • ${entry.people} pers.</span>
                </div>
                <div class="history-result">${formatter.format(entry.total / entry.people)}</div>
            </div>
        `).join('');
    }

    function calculate(shouldSave = true) {
        const bill = parseFloat(billInput.value) || 0;
        const people = parseInt(peopleInput.value) || 1;

        if (bill <= 0) return;

        if (people < 1) {
            perPersonDisplay.textContent = 'Error';
            return;
        }

        const tipAmount = bill * currentTipPercentage;
        const total = bill + tipAmount;
        const perPerson = total / people;

        // Formatear moneda
        const formatter = new Intl.NumberFormat('es-ES', {
            style: 'currency',
            currency: 'EUR'
        });

        tipDisplay.textContent = formatter.format(tipAmount);
        perPersonDisplay.textContent = formatter.format(perPerson);

        // Save to History
        if (shouldSave) {
            saveToHistory(bill, tipAmount, total, people, currentTipPercentage);
        }

        // Animación sutil al cambiar
        perPersonDisplay.animate([
            { transform: 'scale(1)', opacity: 0.5 },
            { transform: 'scale(1.05)', opacity: 1 },
            { transform: 'scale(1)', opacity: 1 }
        ], {
            duration: 200,
            easing: 'ease-out'
        });
    }

    // Eventos
    const calculateBtn = document.getElementById('calculateBtn');
    const resetBtn = document.getElementById('resetBtn');
    const tipBtns = document.querySelectorAll('.tip-btn');

    calculateBtn.addEventListener('click', () => calculate(true));

    resetBtn.addEventListener('click', () => {
        billInput.value = '';
        peopleInput.value = '1';
        tipDisplay.textContent = '€0.00';
        perPersonDisplay.textContent = '€0.00';
        // Reset active tip to default 10%
        tipBtns.forEach(btn => btn.classList.remove('active'));
        const defaultTip = [...tipBtns].find(btn => btn.dataset.pct === "0.1");
        if (defaultTip) defaultTip.classList.add('active');
        currentTipPercentage = 0.10;
    });

    clearHistoryBtn.addEventListener('click', () => {
        history = [];
        localStorage.removeItem('tipHistory');
        renderHistory();
    });

    tipBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            tipBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentTipPercentage = parseFloat(btn.dataset.pct);
            calculate(false); // solo mostrar, no guardar historial
        });
    });

    // Initial render
    renderHistory();

    // Opcional: Calcular al presionar Enter en los inputs
    billInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') calculate(true);
    });
    peopleInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') calculate(true);
    });

    // Permitir solo números y decimales en el total
    billInput.addEventListener('keypress', (e) => {
        if (!/[\d.]/.test(e.key)) {
            e.preventDefault();
        }
    });

    // Asegurar que personas sea al menos 1
    peopleInput.addEventListener('blur', () => {
        if (peopleInput.value === '' || parseInt(peopleInput.value) < 1) {
            peopleInput.value = 1;
        }
    });

    // Supabase Configuration
    const SUPABASE_URL = 'https://najlbgyflgjpyfvvyqcf.supabase.co';
    const SUPABASE_ANON_KEY = 'sb_publishable_s03ofpRWliogwyd15LZ2qg_IUHBfNuZ';

    let supabaseClient = null;
    if (SUPABASE_URL !== 'TU_SUPABASE_URL') {
        supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
    }

    // Contact Form Logic
    const contactForm = document.getElementById('contactForm');
    const formStatus = document.getElementById('formStatus');
    const submitBtn = document.getElementById('submitBtn');

    contactForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        const name = document.getElementById('contactName').value;
        const email = document.getElementById('contactEmail').value;
        const message = document.getElementById('contactMessage').value;

        submitBtn.disabled = true;
        submitBtn.textContent = 'Enviando...';
        formStatus.style.display = 'none';

        try {
            if (!supabaseClient) {
                throw new Error('Supabase no está configurado. Por favor, añade tu URL y Anon Key en script.js');
            }

            const { error } = await supabaseClient
                .from('contacts')
                .insert([{ name, email, message }]);

            if (error) throw error;

            formStatus.textContent = '¡Mensaje enviado con éxito! Nos pondremos en contacto pronto.';
            formStatus.className = 'form-status success';
            formStatus.style.display = 'block';
            contactForm.reset();
        } catch (error) {
            console.error('Error al enviar:', error);
            formStatus.textContent = error.message || 'Hubo un error al enviar el mensaje. Por favor, inténtalo de nuevo.';
            formStatus.className = 'form-status error';
            formStatus.style.display = 'block';
        } finally {
            submitBtn.disabled = false;
            submitBtn.textContent = 'Enviar Mensaje';
        }
    });
});
