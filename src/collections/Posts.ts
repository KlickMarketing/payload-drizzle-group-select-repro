import type { CollectionConfig } from 'payload'

export const Posts: CollectionConfig = {
  slug: 'posts',
  fields: [
    { name: 'slug', type: 'text' },
    {
      name: 'meta',
      type: 'group',
      fields: [{ name: 'tags', type: 'array', fields: [{ name: 'name', type: 'text' }] }],
    },
  ],
}
