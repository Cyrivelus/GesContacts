import {
    getContacts,
    ajouterContact as apiAjouterContact,
    rechercherContact as apiRechercherContact,
    modifierContact as apiModifierContact,
    supprimerContact as apiSupprimerContact,
    upload as apiUploadContacts,
} from './dist/contact.js';

class ContactManager {
    constructor() {
        this.searchTerm = '';
        this.filterField = 'all';
        this.sortField = 'id';
        this.sortDirection = 'asc';
        this.pageSize = 5;
        this.currentPage = 1;

        this.initEventListeners();
        this.afficherContacts();
    }

    initEventListeners() {
        document.getElementById('formAjouter').addEventListener('submit', (e) => this.handleSubmit(e));
        document.getElementById('recherche').addEventListener('input', (e) => this.rechercher(e.target.value));
        document.getElementById('filtreChamp').addEventListener('change', (e) => this.setFiltreChamp(e.target.value));
        document.getElementById('triChamp').addEventListener('change', (e) => this.setTriChamp(e.target.value));
        document.getElementById('triDirection').addEventListener('change', (e) => this.setTriDirection(e.target.value));
        document.getElementById('pageSize').addEventListener('change', (e) => this.setPageSize(Number(e.target.value)));
        document.getElementById('btnAnnuler').addEventListener('click', () => this.resetForm());
        document.getElementById('btnUpload').addEventListener('click', () => this.uploadContacts());
        document.getElementById('btnExportJson').addEventListener('click', () => this.exportJson());
        document.getElementById('btnExportCsv').addEventListener('click', () => this.exportCsv());

        document.getElementById('corpsTable').addEventListener('click', (e) => {
            const btn = e.target;
            if (!btn.matches('button[data-action]')) return;
            const id = Number(btn.dataset.id);
            if (btn.dataset.action === 'edit') {
                this.editerContact(id);
            }
            if (btn.dataset.action === 'delete') {
                this.supprimerContact(id);
            }
        });
    }

    handleSubmit(e) {
        e.preventDefault();
        const idValue = document.getElementById('contactId').value;

        if (idValue) {
            this.modifierContact(Number(idValue));
        } else {
            this.ajouterContact();
        }
    }

    ajouterContact() {
        const contact = this.getFormData();
        if (!contact) return;

        apiAjouterContact(contact);
        this.resetForm();
        this.afficherContacts();
    }

    getFormData() {
        const nom = document.getElementById('nom').value.trim();
        const prenom = document.getElementById('prenom').value.trim();
        const telephone = document.getElementById('telephone').value.trim();
        const email = document.getElementById('email').value.trim();

        if (!nom || !prenom || !telephone || !email) {
            alert('Veuillez remplir tous les champs.');
            return null;
        }

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            alert('Adresse e-mail invalide.');
            return null;
        }

        const telephoneRegex = /^[0-9]{10}$/;
        if (!telephoneRegex.test(telephone)) {
            alert('Numéro de téléphone invalide (10 chiffres requis).');
            return null;
        }

        return { nom, prenom, telephone, email };
    }

    editerContact(id) {
        const contact = getContacts().find((c) => c.id === id);
        if (!contact) return;

        document.getElementById('contactId').value = String(contact.id);
        document.getElementById('nom').value = contact.nom;
        document.getElementById('prenom').value = contact.prenom;
        document.getElementById('telephone').value = contact.telephone;
        document.getElementById('email').value = contact.email;

        document.getElementById('btnAjouter').textContent = 'Enregistrer';
    }

    modifierContact(id) {
        const updates = this.getFormData();
        if (!updates) return;

        apiModifierContact(id, updates);
        this.resetForm();
        this.afficherContacts();
    }

    supprimerContact(id) {
        if (!confirm('Supprimer ce contact ?')) return;
        apiSupprimerContact(id);
        this.resetForm();
        this.afficherContacts();
    }

    setFiltreChamp(value) {
        this.filterField = value;
        this.currentPage = 1;
        this.afficherContacts();
    }

    setTriChamp(value) {
        this.sortField = value;
        this.afficherContacts();
    }

    setTriDirection(value) {
        this.sortDirection = value;
        this.afficherContacts();
    }

    setPageSize(value) {
        this.pageSize = value > 0 ? value : 5;
        this.currentPage = 1;
        this.afficherContacts();
    }

    setPage(page) {
        this.currentPage = page;
        this.afficherContacts();
    }

    getFilteredSortedContacts() {
        const filtered = apiRechercherContact(this.searchTerm, this.filterField);

        filtered.sort((a, b) => {
            const cleA = String(a[this.sortField]).toLowerCase();
            const cleB = String(b[this.sortField]).toLowerCase();
            if (cleA < cleB) return this.sortDirection === 'asc' ? -1 : 1;
            if (cleA > cleB) return this.sortDirection === 'asc' ? 1 : -1;
            return 0;
        });

        return filtered;
    }

    afficherContacts() {
        const tbody = document.getElementById('corpsTable');
        tbody.innerHTML = '';

        const filtered = this.getFilteredSortedContacts();
        const total = filtered.length;
        const totalPages = Math.max(1, Math.ceil(total / this.pageSize));
        if (this.currentPage > totalPages) this.currentPage = totalPages;

        const start = (this.currentPage - 1) * this.pageSize;
        const pageData = filtered.slice(start, start + this.pageSize);

        pageData.forEach((contact) => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${contact.id}</td>
                <td>${contact.nom}</td>
                <td>${contact.prenom}</td>
                <td>${contact.telephone}</td>
                <td>${contact.email}</td>
                <td class="actions">
                    <button data-action="edit" data-id="${contact.id}">Modifier</button>
                    <button data-action="delete" data-id="${contact.id}">Supprimer</button>
                </td>
            `;
            tbody.appendChild(row);
        });

        this.renderPagination(totalPages);
    }

    renderPagination(totalPages) {
        const controle = document.getElementById('paginationControls');
        controle.innerHTML = '';

        const badge = document.createElement('span');
        badge.className = 'pagination-badge';
        badge.textContent = `Page ${this.currentPage} / ${totalPages}`;
        controle.appendChild(badge);

        const totalCount = document.createElement('span');
        totalCount.textContent = `Total ${apiRechercherContact(this.searchTerm, this.filterField).length} contact(s)`;
        totalCount.style.marginRight = '10px';
        controle.appendChild(totalCount);

        const prev = document.createElement('button');
        prev.textContent = 'Précédent';
        prev.disabled = this.currentPage <= 1;
        prev.addEventListener('click', () => this.setPage(this.currentPage - 1));

        const next = document.createElement('button');
        next.textContent = 'Suivant';
        next.disabled = this.currentPage >= totalPages;
        next.addEventListener('click', () => this.setPage(this.currentPage + 1));

        controle.appendChild(prev);
        controle.appendChild(next);
    }

    rechercher(terme) {
        this.searchTerm = terme || '';
        this.currentPage = 1;
        this.afficherContacts();
    }

    uploadContacts() {
        const input = document.getElementById('fichierUpload');
        if (!input.files.length) {
            alert('Sélectionner un fichier JSON ou CSV.');
            return;
        }

        const fichier = input.files[0];
        const lecteur = new FileReader();

        lecteur.onload = (evt) => {
            try {
                let donnees;
                const contenu = evt.target.result;

                if (fichier.name.toLowerCase().endsWith('.csv')) {
                    donnees = this.parseCsv(contenu);
                } else {
                    donnees = JSON.parse(contenu);
                }

                if (!Array.isArray(donnees)) throw new Error('Format invalide : tableau attendu');

                const ajoutes = apiUploadContacts(donnees);
                if (ajoutes === 0) {
                    alert('Aucun contact valide trouvé dans le fichier.');
                    return;
                }

                this.afficherContacts();
                input.value = '';
                alert(`${ajoutes} contact(s) uploadé(s) avec succès.`);
            } catch (error) {
                console.error(error);
                alert('Erreur lors du traitement du fichier : ' + error.message);
            }
        };

        lecteur.readAsText(fichier, 'UTF-8');
    }

    exportJson() {
        const data = JSON.stringify(getContacts(), null, 2);
        this.downloadFile(data, 'contacts-export.json', 'application/json');
    }

    exportCsv() {
        const entetes = ['id', 'nom', 'prenom', 'telephone', 'email'];
        const lignes = [entetes.join(';')];

        getContacts().forEach((c) => {
            lignes.push([c.id, c.nom, c.prenom, c.telephone, c.email].join(';'));
        });

        this.downloadFile(lignes.join('\r\n'), 'contacts-export.csv', 'text/csv');
    }

    downloadFile(contenu, nom, type) {
        const blob = new Blob([contenu], { type });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = nom;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }

    parseCsv(csvText) {
        const lignes = csvText.trim().split(/\r?\n/);
        const result = [];

        if (!lignes.length) return result;

        const entetes = lignes[0].split(';').map((h) => h.trim().toLowerCase());
        lignes.slice(1).forEach((line) => {
            if (!line.trim()) return;
            const valeurs = line.split(';').map((v) => v.trim());
            const contact = {};

            entetes.forEach((entete, index) => {
                contact[entete] = valeurs[index] || '';
            });

            if (contact.nom && contact.prenom && contact.telephone && contact.email) {
                result.push({
                    nom: contact.nom,
                    prenom: contact.prenom,
                    telephone: contact.telephone,
                    email: contact.email,
                });
            }
        });

        return result;
    }

    resetForm() {
        document.getElementById('contactId').value = '';
        document.getElementById('formAjouter').reset();
        document.getElementById('btnAjouter').textContent = 'Ajouter';
    }
}

const manager = new ContactManager();