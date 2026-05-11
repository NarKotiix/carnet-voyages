<?php
// On inclut la connexion à la base de données
require_once 'db.php';

// On dit au navigateur que la réponse sera du JSON
header('Content-Type: application/json; charset=utf-8');
// On autorise les requêtes cross-origin du frontend
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
  http_response_code(204);
  exit;
}

// On regarde quelle méthode HTTP a été utilisée
$methode = $_SERVER['REQUEST_METHOD'];

function lireDonnees()
{
  $contenu = file_get_contents('php://input');
  $donnees = json_decode($contenu, true);

  return is_array($donnees) ? $donnees : [];
}

function validerDonnees($donnees)
{
  return !empty($donnees['destination']) && !empty($donnees['pays']) &&
    !empty($donnees['date_voyage']) && !empty($donnees['recit']);
}

// ─── CAS 1 : Le navigateur veut lire les articles ───────────────
if ($methode === 'GET') {
  $sql = 'SELECT * FROM articles ORDER BY created_at DESC';
  $stmt = $pdo->query($sql);
  $articles = $stmt->fetchAll(PDO::FETCH_ASSOC);
  echo json_encode($articles);   // On envoie les articles en JSON
}

// ─── CAS 2 : Le navigateur veut publier un article ──────────────
elseif ($methode === 'POST') {
  // On récupère les données JSON envoyées par fetch()
  $data = lireDonnees();

  // Validation : on vérifie que les champs obligatoires sont là
  if (!validerDonnees($data)) {
    http_response_code(400);
    echo json_encode(['erreur' => 'Tous les champs sont obligatoires']);
    exit;
  }

  // Requête préparée (protège contre les injections SQL)
  $sql = 'INSERT INTO articles (destination, pays, date_voyage, recit, emoji)
           VALUES (:destination, :pays, :date_voyage, :recit, :emoji)';
  $stmt = $pdo->prepare($sql);
  $stmt->execute([
    ':destination' => htmlspecialchars($data['destination']),
    ':pays'        => htmlspecialchars($data['pays']),
    ':date_voyage' => $data['date_voyage'],
    ':recit'       => htmlspecialchars($data['recit']),
    ':emoji'       => $data['emoji'] ?? '✈️',
  ]);

  // On confirme la création avec un code 201 (Created)
  http_response_code(201);
  echo json_encode([
    'message' => 'Article publié avec succès !',
    'id'      => $pdo->lastInsertId()
  ]);
}

// ─── CAS 3 : Le navigateur veut modifier un article ─────────────
elseif ($methode === 'PUT') {
  $data = lireDonnees();

  if (empty($data['id']) || !validerDonnees($data)) {
    http_response_code(400);
    echo json_encode(['erreur' => 'Données de modification invalides']);
    exit;
  }

  $sql = 'UPDATE articles
          SET destination = :destination,
              pays = :pays,
              date_voyage = :date_voyage,
              recit = :recit,
              emoji = :emoji
          WHERE id = :id';
  $stmt = $pdo->prepare($sql);
  $stmt->execute([
    ':destination' => htmlspecialchars($data['destination']),
    ':pays'        => htmlspecialchars($data['pays']),
    ':date_voyage' => $data['date_voyage'],
    ':recit'       => htmlspecialchars($data['recit']),
    ':emoji'       => $data['emoji'] ?? '✈️',
    ':id'          => (int) $data['id'],
  ]);

  echo json_encode([
    'message' => 'Voyage mis à jour avec succès !',
  ]);
}

// ─── CAS 4 : Le navigateur veut supprimer un article ────────────
elseif ($methode === 'DELETE') {
  $data = lireDonnees();
  $id = (int) ($data['id'] ?? 0);

  if ($id <= 0) {
    http_response_code(400);
    echo json_encode(['erreur' => 'Identifiant invalide']);
    exit;
  }

  $stmt = $pdo->prepare('DELETE FROM articles WHERE id = :id');
  $stmt->execute([':id' => $id]);

  echo json_encode([
    'message' => 'Voyage supprimé avec succès !',
  ]);
} else {
  http_response_code(405);
  echo json_encode(['erreur' => 'Méthode non autorisée']);
}
