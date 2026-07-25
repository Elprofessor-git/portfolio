// Remplacé par le flux S3 en 2 étapes :
//   POST /api/admin/upload/presign  → génère l'URL presigned
//   POST /api/admin/upload/confirm  → confirme après upload direct navigateur → S3
//   DELETE /api/admin/upload/[...key] → supprime un fichier S3
export {}
