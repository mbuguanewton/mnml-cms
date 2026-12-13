import { block, collection, config, derive, fields, readingTime, singleton } from '@n3wtou/mnml-cms';

export default config({
  settings: singleton({
    label: 'Settings',
    preview: '/',
    fields: {
      name: fields.text('Site name', { required: true }),
      tagline: fields.text('Tagline'),
      footer: fields.group('Footer', {
        note: fields.text('Note', {
          help: 'Shown next to the copyright line.',
        }),
        links: fields.array(
          'Links',
          {
            label: fields.text('Label', { required: true }),
            url: fields.url('URL', { required: true }),
          },
          // Up to four links; Add is disabled after that.
          { itemLabel: 'label', max: 4 },
        ),
      }),
    },
    derived: {
      copyright: derive((s) => `© ${new Date().getFullYear()} ${s.name}`, {
        after: 'footer',
      }),
    },
  }),
  home: singleton({
    label: 'Home page',
    preview: '/',
    drafts: true,
    fields: {
      hero: fields.group('Hero', {
        eyebrow: fields.text('Eyebrow'),
        headline: fields.text('Headline'),
        intro: fields.textarea('Intro'),
        ctaLabel: fields.text('Button label'),
        ctaUrl: fields.url('Button link', {
          help: 'A full URL. Leave empty to link to all posts.',
          showIf: { ctaLabel: { empty: false } },
        }),
        image: fields.image('Image', {
          help: 'Optional. Wide images work best.',
        }),
      }),
      featuredPost: fields.reference('Featured post', 'posts', {
        help: 'Shown large under the hero.',
      }),
      postCount: fields.number('Latest posts to show', {
        min: 1,
        max: 12,
        step: 1,
      }),
      seo: fields.seo(),
    },
  }),
  pages: collection({
    label: 'Pages',
    titleField: 'title',
    basePath: '',
    preview: true,
    fields: {
      title: fields.text('Title', { required: true }),
      // Each section is one of these blocks, with only its own fields.
      sections: fields.blocks(
        'Sections',
        {
          hero: block(
            'Hero',
            {
              eyebrow: fields.text('Eyebrow'),
              title: fields.text('Title'),
              intro: fields.textarea('Intro'),
            },
            { description: 'Big heading with a short intro' },
          ),
          text: block('Text', { content: fields.richtext('Content') }),
          latestPosts: block('Latest posts', {
            title: fields.text('Title'),
            count: fields.number('How many', { min: 1, max: 12, step: 1, default: 3 }),
          }),
          divider: block('Divider', {}),
        },
        // A page needs at least one section to publish.
        { itemLabel: 'title', min: 1 },
      ),
      seo: fields.seo(),
    },
  }),
  authors: collection({
    label: 'Authors',
    titleField: 'name',
    basePath: '/authors',
    preview: true,
    // A short list: no filters, no Columns menu, just the search box.
    filters: false,
    columnChoices: false,
    fields: {
      name: fields.text('Name', { required: true }),
      role: fields.text('Role'),
      bio: fields.textarea('Bio'),
      photo: fields.image('Photo'),
    },
  }),
  posts: collection({
    label: 'Posts',
    titleField: 'title',
    basePath: '/posts',
    preview: true,
    // The list's columns (every one sorts). Filters are on for all the filterable fields: category, featured, date, published at, author.
    columns: ['title', 'category', 'date', 'featured'],
    fields: {
      title: fields.text('Title', { required: true }),
      summary: fields.textarea('Summary'),
      // New posts start dated today (worked out when the form opens) and filed under news.
      // `width: 'half'` puts two fields side by side when the form is wide enough.
      date: fields.date('Date', { width: 'half', default: () => new Date().toISOString().slice(0, 10) }),
      // A moment in time, stored in UTC; editors see it in their own time zone.
      publishedAt: fields.datetime('Published at', { width: 'half', default: () => new Date().toISOString() }),
      // Labels for the admin; entries store the values ('news', 'guide', 'opinion').
      category: fields.select(
        'Category',
        [
          { value: 'news', label: 'News' },
          { value: 'guide', label: 'How-to guide' },
          { value: 'opinion', label: 'Opinion' },
        ] as const,
        { default: 'news' },
      ),
      // A checkbox in the admin; featured posts get a badge on their page.
      featured: fields.boolean('Featured'),
      author: fields.reference('Author', 'authors'),
      cover: fields.image('Cover image'),
      content: fields.richtext('Content'),
      // Several entries, in the editor's order (up to 3).
      related: fields.references('Related posts', 'posts', { max: 3, help: 'Shown under the post, in this order' }),
      seo: fields.seo(),
    },
    // Worked out on every read; never stored or edited.
    derived: {
      readingTime: derive((p) => readingTime(p.content), { after: 'content' }),
    },
  }),
});
