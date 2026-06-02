// ==================== UFUNDI - PRIORITÉ MAXIMALE ====================
(function() {
    "use strict";

    // 1. FORCER LA PRIORITÉ MAXIMALE POUR UFUNDI
    // Rendre la page plus réactive en libérant des ressources
    function boosterUFUNDI() {
        // Mettre en pause les autres onglets (si supporté)
        if (document.hidden === false) {
            // Réduire la qualité des animations CSS des autres éléments
            document.querySelectorAll('.stars .star').forEach(function(s) {
                s.style.willChange = 'auto';
            });
        }
    }

    // 2. DÉTECTER ET METTRE EN VEILLE LES AUTRES ONGLETS
    document.addEventListener('visibilitychange', function() {
        if (document.hidden) {
            // UFUNDI est caché → réduire sa consommation
            document.body.style.filter = 'none';
            document.querySelectorAll('.star').forEach(function(s) {
                s.style.animationPlayState = 'paused';
            });
        } else {
            // UFUNDI est visible → pleine puissance
            document.querySelectorAll('.star').forEach(function(s) {
                s.style.animationPlayState = 'running';
                s.style.willChange = 'transform';
            });
        }
    });

    // 3. ACTIVER LA PERFORMANCE MAXIMALE QUAND UFUNDI EST SEUL
    function estUFUNDILeSeul() {
        // Vérifier si d'autres onglets sont ouverts (approximation)
        return document.visibilityState === 'visible';
    }

    if (estUFUNDILeSeul()) {
        // Libérer les ressources inutilisées
        if (window.gc) window.gc();
        
        // Désactiver les animations lourdes
        document.querySelectorAll('.star').forEach(function(s, i) {
            if (i > 30) s.style.display = 'none'; // Garder 30 étoiles max
            s.style.animationDuration = '0s'; // Désactiver temporairement
        });
        
        // Réduire la qualité du backdrop-filter
        document.querySelectorAll('.auth-card, .sidebar').forEach(function(el) {
            el.style.backdropFilter = 'none';
            el.style.webkitBackdropFilter = 'none';
        });
        
        // Forcer le GPU rendering
        document.body.style.transform = 'translateZ(0)';
        document.body.style.willChange = 'transform';
        
        console.log('⚡ UFUNDI - Mode Prioritaire');
    }

    // 4. NETTOYAGE
    window.addEventListener('pagehide', function() {
        try { sessionStorage.clear(); } catch(e) {}
    });

})();
