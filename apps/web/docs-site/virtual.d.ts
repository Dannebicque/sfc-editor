declare module 'virtual:docs-search-index' {
  const index: import('./search.ts').Section[];
  export default index;
}
