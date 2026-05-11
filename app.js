const API_URL = 'api/articles.php';
const DRAPEAUX = {
  fr: '🇫🇷',
  it: '🇮🇹',
  jp: '🇯🇵',
  es: '🇪🇸',
  de: '🇩🇪',
  us: '🇺🇸',
  uk: '🇬🇧',
  gb: '🇬🇧',
  pt: '🇵🇹',
  br: '🇧🇷',
  ca: '🇨🇦',
  ch: '🇨🇭',
  be: '🇧🇪',
  nl: '🇳🇱',
  ma: '🇲🇦',
  tn: '🇹🇳',
  dz: '🇩🇿',
  au: '🇦🇺'
};

let articleEnEditionId = null;
let articlesCache = [];
let toastTimeoutId = null;

const formulaire = document.getElementById('form-voyage');
const boutonSubmit = formulaire.querySelector('button[type="submit"]');
const boutonAnnulerEdition = document.getElementById('annuler-edition');
const messageRetour = document.getElementById('message-retour');
const champDestination = document.getElementById('destination');
const champPays = document.getElementById('pays');
const champDateVoyage = document.getElementById('date_voyage');
const champRecit = document.getElementById('recit');
const champEmoji = document.getElementById('emoji');

function normaliserEmoji(valeur) {
  const code = valeur.trim().toLowerCase();
  return DRAPEAUX[code] || valeur;
}

function obtenirConteneurToast() {
  let conteneur = document.getElementById('toast-container');

  if (!conteneur) {
    conteneur = document.createElement('div');
    conteneur.id = 'toast-container';
    conteneur.setAttribute('aria-live', 'polite');
    conteneur.setAttribute('aria-atomic', 'true');
    document.body.appendChild(conteneur);
  }

  return conteneur;
}

function afficherToast(message, type = 'success') {
  const conteneur = obtenirConteneurToast();
  conteneur.innerHTML = '';

  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.textContent = message;
  conteneur.appendChild(toast);

  clearTimeout(toastTimeoutId);
  toastTimeoutId = window.setTimeout(() => {
    toast.remove();
  }, 3000);
}

champEmoji.addEventListener('input', () => {
  const valeur = champEmoji.value;
  const emoji = normaliserEmoji(valeur);
  if (emoji !== valeur) {
    champEmoji.value = emoji;
  }
});

function reinitialiserEdition() {
  articleEnEditionId = null;
  boutonSubmit.textContent = '✈️ Publier ce voyage';
  boutonAnnulerEdition.hidden = true;
}

function remplirFormulaire(article) {
  articleEnEditionId = Number(article.id);
  champDestination.value = article.destination;
  champPays.value = article.pays;
  champDateVoyage.value = article.date_voyage;
  champRecit.value = article.recit;
  champEmoji.value = article.emoji || '✈️';
  boutonSubmit.textContent = '💾 Enregistrer les modifications';
  boutonAnnulerEdition.hidden = false;
  afficherToast('Mode édition activé', 'info');
  formulaire.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

async function supprimerArticle(id) {
  if (!window.confirm('Supprimer ce voyage ?')) {
    return;
  }

  try {
    const reponse = await fetch(API_URL, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify({ id })
    });

    const texte = await reponse.text();
    let resultat;

    try {
      resultat = JSON.parse(texte);
    } catch (e) {
      throw new Error('Le serveur a répondu avec un contenu non JSON.');
    }

    if (!reponse.ok) {
      throw new Error(resultat.erreur || 'Erreur inconnue');
    }

    if (articleEnEditionId === id) {
      formulaire.reset();
      reinitialiserEdition();
    }

    afficherToast(resultat.message, 'success');
    chargerArticles();
  } catch (erreur) {
    afficherToast(erreur.message, 'error');
    console.error(erreur);
  }
}

async function chargerArticles() {
  const conteneur = document.getElementById('liste-articles');
  conteneur.innerHTML = '<p>Chargement...</p>';

  try {
    const reponse = await fetch(API_URL);
    const texte = await reponse.text();

    let articles;
    try {
      articles = JSON.parse(texte);
    } catch (e) {
      throw new Error('La réponse du serveur n\'est pas un JSON valide.');
    }

    if (!reponse.ok) {
      throw new Error(articles.erreur || 'Erreur serveur');
    }

    if (!Array.isArray(articles) || articles.length === 0) {
      articlesCache = [];
      conteneur.innerHTML = '<p>Aucun voyage publié pour l\'instant.</p>';
      return;
    }

    articlesCache = articles;

    conteneur.innerHTML = articles.map(article => `
      <article class="carte-voyage">
        <div class="carte-entete">
          <span class="emoji">${article.emoji}</span>
          <div>
            <h3>${article.destination}, ${article.pays}</h3>
            <p class="date">Voyage du ${new Date(article.date_voyage).toLocaleDateString('fr-FR')}</p>
          </div>
        </div>
        <p class="recit">${article.recit}</p>
        <div class="carte-actions">
          <button type="button" class="carte-action" data-action="edit" data-id="${article.id}">✏️ Éditer</button>
          <button type="button" class="carte-action supprimer" data-action="delete" data-id="${article.id}">🗑️ Supprimer</button>
        </div>
      </article>
    `).join('');
  } catch (erreur) {
    conteneur.innerHTML = `<p class="erreur">${erreur.message}</p>`;
    console.error(erreur);
  }
}

document.getElementById('liste-articles').addEventListener('click', (event) => {
  const bouton = event.target.closest('button[data-action]');

  if (!bouton) {
    return;
  }

  const id = Number(bouton.dataset.id);

  if (bouton.dataset.action === 'edit') {
    const article = articlesCache.find(element => Number(element.id) === id);

    if (!article) {
      return;
    }

    remplirFormulaire({
      id: article.id,
      destination: article.destination || '',
      pays: article.pays || '',
      date_voyage: article.date_voyage || '',
      recit: article.recit || '',
      emoji: article.emoji || '✈️',
    });
  }

  if (bouton.dataset.action === 'delete') {
    supprimerArticle(id);
  }
});

boutonAnnulerEdition.addEventListener('click', () => {
  formulaire.reset();
  reinitialiserEdition();
  afficherToast('Modification annulée', 'info');
});

formulaire.addEventListener('submit', async (event) => {
  event.preventDefault();

  afficherToast(articleEnEditionId ? 'Mise à jour en cours...' : 'Publication en cours...', 'info');

  const donnees = {
    destination: champDestination.value,
    pays: champPays.value,
    date_voyage: champDateVoyage.value,
    recit: champRecit.value,
    emoji: normaliserEmoji(champEmoji.value || '✈️'),
  };

  try {
    const methode = articleEnEditionId ? 'PUT' : 'POST';
    const chargeUtile = articleEnEditionId ? { id: articleEnEditionId, ...donnees } : donnees;

    const reponse = await fetch(API_URL, {
      method: methode,
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify(chargeUtile)
    });

    const texte = await reponse.text();

    let resultat;
    try {
      resultat = JSON.parse(texte);
    } catch (e) {
      throw new Error('Le serveur a répondu avec un contenu non JSON.');
    }

    if (reponse.ok) {
      event.target.reset();
      reinitialiserEdition();
      afficherToast(resultat.message, 'success');
      chargerArticles();
    } else {
      afficherToast('Erreur : ' + (resultat.erreur || 'Erreur inconnue'), 'error');
    }
  } catch (erreur) {
    afficherToast(erreur.message, 'error');
    console.error(erreur);
  }
});

chargerArticles();