const predictionForm = document.getElementById('predictionForm');
const resultsContent = document.getElementById('resultsContent');
const loadingState = document.getElementById('loadingState');
const formMessage = document.getElementById('formMessage');

predictionForm.addEventListener('submit', async (event) => {
    event.preventDefault();

    const formData = new FormData(predictionForm);
    const payload = Object.fromEntries(formData.entries());

    setFormMessage('');
    resultsContent.classList.add('opacity-20');
    loadingState.classList.remove('hidden');

    try {
        const response = await fetch('/predict', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(payload),
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.error || 'Prediction failed.');
        }

        const rating = Number(result.rating).toFixed(1);
        document.getElementById('ratingValue').innerText = rating;
        updateStars(Number(rating));
        updateInsights(Number(payload.cost), Number(rating));
    } catch (error) {
        setFormMessage(error.message, true);
    } finally {
        loadingState.classList.add('hidden');
        resultsContent.classList.remove('opacity-20');
    }
});

function setFormMessage(message, isError = false) {
    if (!message) {
        formMessage.className = 'hidden text-sm font-semibold';
        formMessage.textContent = '';
        return;
    }

    formMessage.className = `text-sm font-semibold ${isError ? 'text-red-700' : 'text-[#213885]'}`;
    formMessage.textContent = message;
}

function updateStars(rating) {
    const starContainer = document.getElementById('starRating');
    starContainer.innerHTML = '';
    const roundedRating = Math.max(0, Math.min(5, rating));
    const fullStars = Math.floor(roundedRating);
    for(let i=0; i<5; i++) {
        const color = i < fullStars ? '#893172' : '#CCCACC';
        starContainer.innerHTML += `<svg class="w-8 h-8" fill="${color}" viewBox="0 0 20 20"><path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z"/></svg>`;
    }
}

function updateInsights(cost, rating) {
    const insights = document.getElementById('insightList');
    const recs = document.getElementById('recList');

    if (rating >= 4.0) {
        insights.innerHTML = '<li>• Model confidence is strong for this setup.</li><li>• Current operating mix supports higher ratings.</li>';
        recs.innerHTML = '<li>• Preserve service consistency during peak hours.</li><li>• Highlight strongest channels in promotions.</li>';
        return;
    }

    if (cost > 1000) {
        insights.innerHTML = '<li>• Premium pricing may be limiting reach.</li><li>• Guests may expect a stronger dine-in experience.</li>';
        recs.innerHTML = '<li>• Test value bundles or timed offers.</li><li>• Strengthen premium positioning in the menu and ambience.</li>';
    } else {
        insights.innerHTML = '<li>• Price point is accessible for broader demand.</li><li>• Operational consistency is likely the larger driver.</li>';
        recs.innerHTML = '<li>• Improve fulfillment speed and order accuracy.</li><li>• Encourage repeat reviews from regular customers.</li>';
    }
}