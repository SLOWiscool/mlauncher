export type ModrinthProjectType = 'mod' | 'modpack' | 'resourcepack' | 'shader'
export type ModrinthProjectStatus = 'approved' | 'archived' | 'rejected' | 'draft' | 'unlisted' | 'processing' | 'unknown'
export type ModrinthSortType = 'relevance' | 'downloads' | 'follows' | 'newest' | 'updated'

export interface ModrinthSearchOptions {
  query: string
  facets?: string[][]
  index?: ModrinthSortType
  offset?: number
  limit?: number
}

export interface ModrinthSearchResult {
  hits: ModrinthProjectHit[]
  total_hits: number
  offset: number
  limit: number
}

export interface ModrinthProjectHit {
  project_id: string
  project_type: ModrinthProjectType
  slug: string
  author: string
  title: string
  description: string
  categories: string[]
  display_categories: string[]
  versions: string[]
  downloads: number
  follows: number
  icon_url: string
  date_created: string
  date_modified: string
  latest_version: string
  license: string
  client_side: string
  server_side: string
  gallery: string[]
  featured: boolean
  color?: number
}

export interface ModrinthProject {
  id: string
  slug: string
  title: string
  description: string
  body: string
  body_url?: string
  published: string
  updated: string
  status: ModrinthProjectStatus
  license: {
    id: string
    name: string
    url?: string
  }
  client_side: 'required' | 'optional' | 'unsupported' | 'unknown'
  server_side: 'required' | 'optional' | 'unsupported' | 'unknown'
  downloads: number
  follows: number
  categories: string[]
  display_categories: string[]
  gallery: ModrinthGalleryEntry[]
  icon_url: string
  color?: number
  thread_id?: string
  monetization?: boolean
  versions: string[]
  game_versions: string[]
  loaders: string[]
}

export interface ModrinthGalleryEntry {
  url: string
  featured: boolean
  title?: string
  description?: string
  created: string
  ordering: number
}

export interface ModrinthVersion {
  id: string
  project_id: string
  author_id: string
  featured: boolean
  name: string
  version_number: string
  changelog: string
  changelog_url?: string
  date_published: string
  downloads: number
  version_type: 'release' | 'beta' | 'alpha'
  status: 'listed' | 'archived' | 'draft' | 'unlisted'
  requested_status?: string
  files: ModrinthVersionFile[]
  dependencies: ModrinthDependency[]
  game_versions: string[]
  version_type_mod: string[]
  loaders: string[]
}

export interface ModrinthVersionFile {
  hashes: {
    sha1: string
    sha512: string
  }
  url: string
  filename: string
  primary: boolean
  size: number
}

export interface ModrinthDependency {
  version_id?: string
  project_id?: string
  file_name?: string
  dependency_type: 'required' | 'optional' | 'incompatible' | 'embedded'
}

export interface ModrinthAuthor {
  id: string
  username: string
  name: string
  email?: string
  avatar_url: string
  bio: string
  created: string
  role: string
  badges: number
}

export interface ModrinthCategory {
  icon: string
  name: string
  project_type: ModrinthProjectType
  header: string
}

export interface ModrinthLoader {
  name: string
  supported_versions: string[]
}

export const MODRINTH_API_URL = 'https://api.modrinth.com/v2'
