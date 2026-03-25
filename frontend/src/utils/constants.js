export const API_BASE_URL = "/api/v1"

export const DOC_TYPES = {
  cni:         { label: "CNI",         color: "green"  },
  passeport:   { label: "Passeport",   color: "green"  },
  nina:        { label: "NINA",        color: "green"  },
  senelec:     { label: "SENELEC",     color: "orange" },
  sones:       { label: "SONES",       color: "orange" },
  attestation: { label: "Attestation", color: "gold"   },
  inconnu:     { label: "Inconnu",     color: "gray"   },
}

export const STATUS = {
  en_attente: { label: "En attente", color: "gray"   },
  en_cours:   { label: "En cours",   color: "gold"   },
  valide:     { label: "Valide",     color: "green"  },
  invalide:   { label: "Invalide",   color: "red"    },
  suspect:    { label: "Suspect",    color: "orange" },
  erreur:     { label: "Erreur",     color: "red"    },
}

export const ROLES = {
  admin:    "Administrateur",
  agent:    "Agent",
  client:   "Client",
  employer: "Employeur",
  viewer:   "Lecteur",
}

export const MAX_FILE_SIZE = 10 * 1024 * 1024
export const ALLOWED_TYPES = ["image/jpeg","image/png","image/webp","application/pdf"]