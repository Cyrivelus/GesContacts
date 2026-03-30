interface Contact {
  id: number;
  nom: string;
  prenom: string;
  telephone: string;
  email: string;
}

const STORAGE_KEY = "contacts";
let contacts: Contact[] = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
let nextId = contacts.length ? Math.max(...contacts.map((c) => c.id)) + 1 : 1;
let modeEdition = false;
let idEnEdition: number | null = null;

// --- CORRECTIF ALERTE DE SÉCURITÉ (CSP) ---
// Injecte une politique de sécurité pour faire taire l'avertissement d'Electron
const meta = document.createElement("meta");
meta.httpEquiv = "Content-Security-Policy";
meta.content =
  "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline';";
document.head.appendChild(meta);

// --- FONCTIONS LOGIQUES ---
function saveContacts() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(contacts));
}

function ajouterContact(
  nom: string,
  prenom: string,
  telephone: string,
  email: string,
): Contact {
  const contact: Contact = {
    id: nextId++,
    nom: nom.trim(),
    prenom: prenom.trim(),
    telephone: telephone.trim(),
    email: email.trim(),
  };
  contacts.push(contact);
  saveContacts();
  return contact;
}

function modifierContact(
  id: number,
  updates: Partial<Omit<Contact, "id">>,
): void {
  const index = contacts.findIndex((c) => c.id === id);
  if (index !== -1) {
    contacts[index] = { ...contacts[index], ...updates };
    saveContacts();
  }
}

function supprimerContact(id: number): void {
  contacts = contacts.filter((c) => c.id !== id);
  saveContacts();
}

// --- LOGIQUE DU DOM (INTERFACE) ---
const corpsTable = document.getElementById(
  "corpsTable",
) as HTMLTableSectionElement;
const formAjouter = document.getElementById("formAjouter") as HTMLFormElement;
const formTitle = document.getElementById("formTitle") as HTMLElement;
const btnAjouter = document.getElementById("btnAjouter") as HTMLButtonElement;
const btnAnnuler = document.getElementById("btnAnnuler") as HTMLButtonElement;
const inputRecherche = document.getElementById("recherche") as HTMLInputElement;
const filtreChamp = document.getElementById("filtreChamp") as HTMLSelectElement;

function rafraichirTableau(listeAffichee: Contact[] = contacts) {
  if (!corpsTable) return;
  corpsTable.innerHTML = "";

  listeAffichee.forEach((contact) => {
    const row = document.createElement("tr");
    row.innerHTML = `
            <td>${contact.id}</td>
            <td>${contact.nom}</td>
            <td>${contact.prenom}</td>
            <td>${contact.telephone}</td>
            <td>${contact.email}</td>
            <td class="actions">
                <button onclick="preparerModification(${contact.id})" style="background:#f0ad4e;">Modifier</button>
                <button onclick="gererSuppression(${contact.id})" style="background:#d9534f;">Supprimer</button>
            </td>
        `;
    corpsTable.appendChild(row);
  });
}

// GESTION DE LA RECHERCHE DYNAMIQUE
function executerRecherche() {
  if (!inputRecherche || !filtreChamp) return;

  const query = inputRecherche.value.toLowerCase();
  const champ = filtreChamp.value;

  if (!query) {
    rafraichirTableau(contacts);
    return;
  }

  const resultats = contacts.filter((contact) => {
    const data = {
      nom: contact.nom.toLowerCase(),
      prenom: contact.prenom.toLowerCase(),
      telephone: contact.telephone,
      email: contact.email.toLowerCase(),
    };

    if (champ === "all") {
      return Object.values(data).some((val) => val.includes(query));
    }
    return data[champ as keyof typeof data]?.includes(query);
  });

  rafraichirTableau(resultats);
}

if (inputRecherche) inputRecherche.addEventListener("input", executerRecherche);
if (filtreChamp) filtreChamp.addEventListener("change", executerRecherche);

// BIND DES ACTIONS SUR LA FENÊTRE (Pour Electron)
(window as any).gererSuppression = function (id: number) {
  supprimerContact(id);
  rafraichirTableau();
};

(window as any).preparerModification = function (id: number) {
  const contact = contacts.find((c) => c.id === id);
  if (!contact) return;

  (document.getElementById("nom") as HTMLInputElement).value = contact.nom;
  (document.getElementById("prenom") as HTMLInputElement).value =
    contact.prenom;
  (document.getElementById("telephone") as HTMLInputElement).value =
    contact.telephone;
  (document.getElementById("email") as HTMLInputElement).value = contact.email;

  modeEdition = true;
  idEnEdition = id;

  // Le correctif est ici : on vérifie que les éléments existent bien avant de manipuler
  if (formTitle) formTitle.innerText = "Modifier le contact";
  if (btnAjouter) btnAjouter.innerText = "Mettre à jour";
  if (btnAnnuler) btnAnnuler.style.display = "inline-block";
};

if (btnAnnuler) {
  btnAnnuler.addEventListener("click", () => {
    if (formAjouter) formAjouter.reset();
    modeEdition = false;
    idEnEdition = null;
    if (formTitle) formTitle.innerText = "Ajouter un contact";
    if (btnAjouter) btnAjouter.innerText = "Ajouter";
    btnAnnuler.style.display = "none";
  });
}

if (formAjouter) {
  formAjouter.addEventListener("submit", (e) => {
    e.preventDefault();

    const nom = (document.getElementById("nom") as HTMLInputElement).value;
    const prenom = (document.getElementById("prenom") as HTMLInputElement)
      .value;
    const telephone = (document.getElementById("telephone") as HTMLInputElement)
      .value;
    const email = (document.getElementById("email") as HTMLInputElement).value;

    if (modeEdition && idEnEdition !== null) {
      modifierContact(idEnEdition, { nom, prenom, telephone, email });
      if (btnAnnuler) btnAnnuler.click(); // Reset le formulaire
    } else {
      ajouterContact(nom, prenom, telephone, email);
      formAjouter.reset();
    }
    rafraichirTableau();
  });
}

// GESTION DE L'UPLOAD JSON
const fichierUpload = document.getElementById(
  "fichierUpload",
) as HTMLInputElement;
const btnUpload = document.getElementById("btnUpload") as HTMLButtonElement;

if (btnUpload && fichierUpload) {
  btnUpload.addEventListener("click", () => {
    const file = fichierUpload.files?.[0];
    if (!file) {
      alert("Veuillez sélectionner un fichier JSON d'abord.");
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const json = JSON.parse(e.target?.result as string);
        if (Array.isArray(json)) {
          json.forEach((item) => {
            if (item.nom && item.prenom && item.telephone && item.email) {
              ajouterContact(item.nom, item.prenom, item.telephone, item.email);
            }
          });
          rafraichirTableau();
          alert("Importation réussie !");
          fichierUpload.value = "";
        }
      } catch (err) {
        alert("Erreur lors de la lecture du fichier JSON.");
      }
    };
    reader.readAsText(file);
  });
}

// INIT
document.addEventListener("DOMContentLoaded", () => {
  rafraichirTableau();
});
