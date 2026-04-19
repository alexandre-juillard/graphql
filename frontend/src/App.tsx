import { gql } from '@apollo/client'
import { useApolloClient } from '@apollo/client/react'
import { useEffect, useState } from 'react'
import './App.css'

const GET_ALL_USERS = gql`
  query GetAllUsers {
    allUsers {
      id
      name
      email
      age
    }
  }
`

const FILTER_USERS = gql`
  query FilterUsers($filters: UserFilter!) {
    filterUsers(filters: $filters) {
      id
      name
      email
      age
    }
  }
`

const SEARCH_USERS = gql`
  query SearchUsers($filters: AdvancedUserFilter!, $pagination: PaginationInput!) {
    searchUsers(filters: $filters, pagination: $pagination) {
      data {
        id
        name
        email
        age
      }
      total
      page
      pageSize
      totalPages
    }
  }
`

const CREATE_USER = gql`
  mutation CreateUser($input: CreateUserInput!) {
    createUser(input: $input) {
      id
      name
      email
      age
    }
  }
`

const UPDATE_USER = gql`
  mutation UpdateUser($id: Int!, $input: UpdateUserInput!) {
    updateUser(id: $id, input: $input) {
      id
      name
      email
      age
    }
  }
`

const DELETE_USER = gql`
  mutation DeleteUser($id: Int!) {
    deleteUser(id: $id) {
      success
      message
      id
    }
  }
`

const VALIDATE_UNIQUE_EMAIL = gql`
  mutation ValidateUniqueEmail($email: String!, $excludedUserId: Int) {
    validateUniqueEmail(email: $email, excludedUserId: $excludedUserId) {
      isUnique
      normalizedEmail
      message
    }
  }
`

type User = {
  id: string
  name: string
  email: string
  age: number
}

type GetAllUsersData = {
  allUsers: User[]
}

type FilterUsersData = {
  filterUsers: User[]
}

type SearchUsersData = {
  searchUsers: {
    data: User[]
    total: number
    page: number
    pageSize: number
    totalPages: number
  }
}

type ExactFilters = {
  name: string
  email: string
  age: string
}

type AdvancedFilters = {
  nameContains: string
  emailContains: string
  minAge: string
  maxAge: string
  page: string
  pageSize: string
}

type SortField = 'id' | 'name' | 'email' | 'age'
type SortOrder = 'asc' | 'desc'
type Page = 'home' | 'manage'
type ClientKey = 'clientA' | 'clientB'

type UserForm = {
  name: string
  email: string
  age: string
}

type MutationSecurityForm = {
  token: string
}

type CreateUserData = {
  createUser: User
}

type UpdateUserData = {
  updateUser: User
}

type DeleteUserData = {
  deleteUser: {
    success: boolean
    message: string
    id: number
  }
}

type ValidateUniqueEmailData = {
  validateUniqueEmail: {
    isUnique: boolean
    normalizedEmail: string
    message: string
  }
}

const initialExactFilters: ExactFilters = {
  name: '',
  email: '',
  age: '',
}

const initialAdvancedFilters: AdvancedFilters = {
  nameContains: '',
  emailContains: '',
  minAge: '',
  maxAge: '',
  page: '1',
  pageSize: '10',
}

const initialUserForm: UserForm = {
  name: '',
  email: '',
  age: '',
}

const initialMutationSecurityForm: MutationSecurityForm = {
  token: '',
}

const clientOptions: Record<ClientKey, { label: string; apiUrl: string; databaseName: string }> = {
  clientA: {
    label: 'Client A',
    apiUrl: 'http://localhost:4001/graphql',
    databaseName: 'graphql_users_client_a',
  },
  clientB: {
    label: 'Client B',
    apiUrl: 'http://localhost:4002/graphql',
    databaseName: 'graphql_users_client_b',
  },
}

const parseOptionalInt = (value: string) => {
  if (value.trim() === '') {
    return undefined
  }

  return Number.parseInt(value, 10)
}

const sortUsers = (users: User[], field: SortField, order: SortOrder) => {
  const sortedUsers = [...users].sort((left, right) => {
    if (field === 'id' || field === 'age') {
      const leftValue = Number(left[field])
      const rightValue = Number(right[field])
      return leftValue - rightValue
    }

    return left[field].localeCompare(right[field], 'fr', { sensitivity: 'base' })
  })

  return order === 'asc' ? sortedUsers : sortedUsers.reverse()
}

function App() {
  const client = useApolloClient()
  const [page, setPage] = useState<Page>('home')
  const [selectedClient, setSelectedClient] = useState<ClientKey>('clientA')
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(false)
  const [hasSearched, setHasSearched] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [queryUsed, setQueryUsed] = useState('aucune')
  const [resultSummary, setResultSummary] = useState('')
  const [exactFilters, setExactFilters] = useState<ExactFilters>(initialExactFilters)
  const [advancedFilters, setAdvancedFilters] = useState<AdvancedFilters>(initialAdvancedFilters)
  const [sortField, setSortField] = useState<SortField>('id')
  const [sortOrder, setSortOrder] = useState<SortOrder>('asc')
  const [managementUsers, setManagementUsers] = useState<User[]>([])
  const [managementLoading, setManagementLoading] = useState(false)
  const [managementError, setManagementError] = useState('')
  const [managementSuccess, setManagementSuccess] = useState('')
  const [editingUserId, setEditingUserId] = useState<string | null>(null)
  const [userForm, setUserForm] = useState<UserForm>(initialUserForm)
  const [mutationSecurityForm, setMutationSecurityForm] = useState<MutationSecurityForm>(
    initialMutationSecurityForm,
  )

  const selectedClientConfig = clientOptions[selectedClient]
  const sortedUsers = sortUsers(users, sortField, sortOrder)

  const buildRequestContext = (headers?: Record<string, string>) => ({
    apiUrl: selectedClientConfig.apiUrl,
    ...(headers ? { headers } : {}),
  })

  const handleClientChange = (nextClient: ClientKey) => {
    setSelectedClient(nextClient)
    setUsers([])
    setHasSearched(false)
    setErrorMessage('')
    setQueryUsed('aucune')
    setResultSummary('')
    setManagementUsers([])
    setManagementError('')
    setManagementSuccess('')
    setEditingUserId(null)
    setUserForm(initialUserForm)
  }

  const loadManagementUsers = async () => {
    setManagementLoading(true)
    setManagementError('')

    try {
      const { data } = await client.query<GetAllUsersData>({
        query: GET_ALL_USERS,
        fetchPolicy: 'network-only',
        context: buildRequestContext(),
      })

      setManagementUsers(data?.allUsers ?? [])
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Erreur inconnue.'
      setManagementUsers([])
      setManagementError(message)
    } finally {
      setManagementLoading(false)
    }
  }

  useEffect(() => {
    if (page === 'manage') {
      void loadManagementUsers()
    }
  }, [page, selectedClient])

  const loadAllUsers = async () => {
    setLoading(true)
    setErrorMessage('')
    setHasSearched(true)

    try {
      const { data } = await client.query<GetAllUsersData>({
        query: GET_ALL_USERS,
        fetchPolicy: 'network-only',
        context: buildRequestContext(),
      })

      const allUsers = data?.allUsers ?? []

      setUsers(allUsers)
      setQueryUsed('allUsers')
      setResultSummary(`${allUsers.length} utilisateur(s) trouvé(s).`)
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Erreur inconnue.'
      setUsers([])
      setQueryUsed('allUsers')
      setResultSummary('')
      setErrorMessage(message)
    } finally {
      setLoading(false)
    }
  }

  const applyFilters = async () => {
    const exactName = exactFilters.name.trim()
    const exactEmail = exactFilters.email.trim()
    const exactAge = parseOptionalInt(exactFilters.age)
    const minAge = parseOptionalInt(advancedFilters.minAge)
    const maxAge = parseOptionalInt(advancedFilters.maxAge)
    const page = parseOptionalInt(advancedFilters.page) ?? 1
    const pageSize = parseOptionalInt(advancedFilters.pageSize) ?? 10
    const advancedName = advancedFilters.nameContains.trim()
    const advancedEmail = advancedFilters.emailContains.trim()

    if (exactFilters.age.trim() !== '' && Number.isNaN(exactAge)) {
      setErrorMessage('L\'âge exact doit être un nombre entier.')
      return
    }

    if (advancedFilters.minAge.trim() !== '' && Number.isNaN(minAge)) {
      setErrorMessage('L\'âge minimum doit être un nombre entier.')
      return
    }

    if (advancedFilters.maxAge.trim() !== '' && Number.isNaN(maxAge)) {
      setErrorMessage('L\'âge maximum doit être un nombre entier.')
      return
    }

    if (page <= 0 || pageSize <= 0) {
      setErrorMessage('La page et la taille de page doivent être supérieures à 0.')
      return
    }

    const advancedCriteriaCount = [advancedName, advancedEmail]
      .filter((value) => value !== '').length + [minAge, maxAge].filter((value) => value !== undefined).length

    setLoading(true)
    setErrorMessage('')
    setHasSearched(true)

    try {
      if (advancedCriteriaCount >= 2) {
        const { data } = await client.query<SearchUsersData>({
          query: SEARCH_USERS,
          variables: {
            filters: {
              ...(advancedName ? { nameContains: advancedName } : {}),
              ...(advancedEmail ? { emailContains: advancedEmail } : {}),
              ...(minAge !== undefined ? { minAge } : {}),
              ...(maxAge !== undefined ? { maxAge } : {}),
            },
            pagination: {
              page,
              pageSize,
            },
          },
          fetchPolicy: 'network-only',
          context: buildRequestContext(),
        })

        const searchResult = data?.searchUsers

        if (!searchResult) {
          setUsers([])
          setQueryUsed('searchUsers')
          setResultSummary('')
          setErrorMessage('Aucune donnée n\'a été retournée par searchUsers.')
          return
        }

        setUsers(searchResult.data)
        setQueryUsed('searchUsers')
        setResultSummary(
          `${searchResult.total} résultat(s) au total, page ${searchResult.page}/${searchResult.totalPages}.`,
        )
        return
      }

      if (advancedCriteriaCount === 1) {
        setUsers([])
        setQueryUsed('searchUsers')
        setResultSummary('')
        setErrorMessage('La recherche avancée demande au moins 2 critères, comme dans le backend.')
        return
      }

      const hasExactFilters = exactName !== '' || exactEmail !== '' || exactAge !== undefined

      if (hasExactFilters) {
        const { data } = await client.query<FilterUsersData>({
          query: FILTER_USERS,
          variables: {
            filters: {
              ...(exactName ? { name: exactName } : {}),
              ...(exactEmail ? { email: exactEmail } : {}),
              ...(exactAge !== undefined ? { age: exactAge } : {}),
            },
          },
          fetchPolicy: 'network-only',
          context: buildRequestContext(),
        })

        const filteredUsers = data?.filterUsers ?? []

        setUsers(filteredUsers)
        setQueryUsed('filterUsers')
        setResultSummary(`${filteredUsers.length} utilisateur(s) trouvé(s).`)
        return
      }

      await loadAllUsers()
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Erreur inconnue.'
      setUsers([])
      setResultSummary('')
      setErrorMessage(message)
    } finally {
      setLoading(false)
    }
  }

  const resetFilters = () => {
    setExactFilters(initialExactFilters)
    setAdvancedFilters(initialAdvancedFilters)
    setSortField('id')
    setSortOrder('asc')
    setUsers([])
    setHasSearched(false)
    setErrorMessage('')
    setResultSummary('')
    setQueryUsed('aucune')
  }

  const resetUserForm = () => {
    setUserForm(initialUserForm)
    setEditingUserId(null)
  }

  const startEditingUser = (user: User) => {
    setEditingUserId(user.id)
    setUserForm({
      name: user.name,
      email: user.email,
      age: String(user.age),
    })
    setManagementSuccess('')
    setManagementError('')
  }

  const handleUserFormSubmit = async () => {
    const name = userForm.name.trim()
    const email = userForm.email.trim()
    const age = Number.parseInt(userForm.age, 10)
    const mutationToken = mutationSecurityForm.token.trim()

    if (name === '' || email === '' || userForm.age.trim() === '') {
      setManagementError('Tous les champs sont requis.')
      setManagementSuccess('')
      return
    }

    if (mutationToken === '') {
      setManagementError('Le jeton de securite est requis pour les mutations.')
      setManagementSuccess('')
      return
    }

    if (Number.isNaN(age) || age < 0) {
      setManagementError('L\'âge doit être un nombre entier positif ou zéro.')
      setManagementSuccess('')
      return
    }

    setManagementLoading(true)
    setManagementError('')
    setManagementSuccess('')

    try {
      const { data: emailValidationData } = await client.mutate<ValidateUniqueEmailData>({
        mutation: VALIDATE_UNIQUE_EMAIL,
        variables: {
          email,
          excludedUserId: editingUserId ? Number.parseInt(editingUserId, 10) : undefined,
        },
        context: buildRequestContext({
          'x-api-token': mutationToken,
        }),
      })

      const emailValidation = emailValidationData?.validateUniqueEmail

      if (!emailValidation) {
        setManagementError('La vérification de l\'email a échoué.')
        return
      }

      if (!emailValidation.isUnique) {
        setManagementError(emailValidation.message)
        return
      }

      if (editingUserId) {
        await client.mutate<UpdateUserData>({
          mutation: UPDATE_USER,
          variables: {
            id: Number.parseInt(editingUserId, 10),
            input: {
              name,
              email: emailValidation.normalizedEmail,
              age,
            },
          },
          context: buildRequestContext({
            'x-api-token': mutationToken,
          }),
        })

        setManagementSuccess('Utilisateur modifié avec succès.')
      } else {
        await client.mutate<CreateUserData>({
          mutation: CREATE_USER,
          variables: {
            input: {
              name,
              email: emailValidation.normalizedEmail,
              age,
            },
          },
          context: buildRequestContext({
            'x-api-token': mutationToken,
          }),
        })

        setManagementSuccess('Utilisateur ajouté avec succès.')
      }

      resetUserForm()
      await loadManagementUsers()
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Erreur inconnue.'
      setManagementError(message)
    } finally {
      setManagementLoading(false)
    }
  }

  const handleDeleteUser = async (id: string) => {
    const mutationToken = mutationSecurityForm.token.trim()

    if (mutationToken === '') {
      setManagementError('Le jeton de securite est requis pour les mutations.')
      setManagementSuccess('')
      return
    }

    setManagementLoading(true)
    setManagementError('')
    setManagementSuccess('')

    try {
      const { data } = await client.mutate<DeleteUserData>({
        mutation: DELETE_USER,
        variables: {
          id: Number.parseInt(id, 10),
        },
        context: buildRequestContext({
          'x-api-token': mutationToken,
        }),
      })

      setManagementSuccess(data?.deleteUser.message ?? 'Utilisateur supprimé avec succès.')

      if (editingUserId === id) {
        resetUserForm()
      }

      await loadManagementUsers()
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Erreur inconnue.'
      setManagementError(message)
    } finally {
      setManagementLoading(false)
    }
  }

  if (page === 'manage') {
    return (
      <main className="page">
        <section className="panel">
          <div className="top-bar">
            <h1>Gestion des utilisateurs</h1>
            <button className="secondary-button" onClick={() => setPage('home')}>
              Retour a l'accueil
            </button>
          </div>

          <div className="client-selector-card">
            <label>
              Client actif
              <select
                value={selectedClient}
                onChange={(event) => handleClientChange(event.target.value as ClientKey)}
              >
                <option value="clientA">Client A</option>
                <option value="clientB">Client B</option>
              </select>
            </label>
            <p className="client-info">
              Endpoint : {selectedClientConfig.apiUrl} - Base Atlas : {selectedClientConfig.databaseName}
            </p>
          </div>

          <p className="description">
            Cette page permet d'ajouter, modifier et supprimer des utilisateurs.
          </p>

          <div className="form-card">
            <h2>Securite des mutations</h2>
            <div className="filters-grid filters-grid-small">
              <label>
                Jeton autorise
                <input
                  type="password"
                  value={mutationSecurityForm.token}
                  onChange={(event) =>
                    setMutationSecurityForm({ token: event.target.value })
                  }
                  placeholder="dev-mutation-token"
                />
              </label>
            </div>
          </div>

          <div className="form-card">
            <h2>{editingUserId ? 'Modifier un utilisateur' : 'Ajouter un utilisateur'}</h2>
            <div className="filters-grid">
              <label>
                Nom
                <input
                  type="text"
                  value={userForm.name}
                  onChange={(event) => setUserForm({ ...userForm, name: event.target.value })}
                />
              </label>

              <label>
                Email
                <input
                  type="text"
                  value={userForm.email}
                  onChange={(event) => setUserForm({ ...userForm, email: event.target.value })}
                />
              </label>

              <label>
                Age
                <input
                  type="number"
                  value={userForm.age}
                  onChange={(event) => setUserForm({ ...userForm, age: event.target.value })}
                />
              </label>
            </div>

            <div className="actions">
              <button className="load-button" onClick={handleUserFormSubmit} disabled={managementLoading}>
                {editingUserId ? 'Enregistrer la modification' : 'Ajouter l\'utilisateur'}
              </button>
              <button className="secondary-button" onClick={resetUserForm} disabled={managementLoading}>
                Vider le formulaire
              </button>
            </div>
          </div>

          {managementSuccess ? <p className="message success">{managementSuccess}</p> : null}
          {managementError ? <p className="message error">{managementError}</p> : null}

          <div className="top-bar list-header">
            <h2>Liste actuelle</h2>
            <button className="secondary-button" onClick={loadManagementUsers} disabled={managementLoading}>
              {managementLoading ? 'Chargement...' : 'Rafraichir la liste'}
            </button>
          </div>

          {managementUsers.length > 0 ? (
            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Nom</th>
                    <th>Email</th>
                    <th>Age</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {managementUsers.map((user) => (
                    <tr key={user.id}>
                      <td>{user.id}</td>
                      <td>{user.name}</td>
                      <td>{user.email}</td>
                      <td>{user.age}</td>
                      <td>
                        <div className="row-actions">
                          <button
                            className="secondary-button small-button"
                            onClick={() => startEditingUser(user)}
                            disabled={managementLoading}
                          >
                            Modifier
                          </button>
                          <button
                            className="danger-button small-button"
                            onClick={() => handleDeleteUser(user.id)}
                            disabled={managementLoading}
                          >
                            Supprimer
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}

          {!managementLoading && managementUsers.length === 0 && !managementError ? (
            <p className="message">Aucun utilisateur a afficher.</p>
          ) : null}
        </section>
      </main>
    )
  }

  return (
    <main className="page">
      <section className="panel">
        <div className="top-bar">
          <h1>Liste des utilisateurs</h1>
          <button className="secondary-button" onClick={() => setPage('manage')}>
            Gerer les utilisateurs
          </button>
        </div>

        <div className="client-selector-card">
          <label>
            Client actif
            <select
              value={selectedClient}
              onChange={(event) => handleClientChange(event.target.value as ClientKey)}
            >
              <option value="clientA">Client A</option>
              <option value="clientB">Client B</option>
            </select>
          </label>
          <p className="client-info">
            Endpoint : {selectedClientConfig.apiUrl} - Base Atlas : {selectedClientConfig.databaseName}
          </p>
        </div>

        <div className="filters-section">
          <h2>Filtres exacts</h2>
          <div className="filters-grid">
            <label>
              Nom
              <input
                type="text"
                value={exactFilters.name}
                onChange={(event) =>
                  setExactFilters({ ...exactFilters, name: event.target.value })
                }
              />
            </label>

            <label>
              Email
              <input
                type="text"
                value={exactFilters.email}
                onChange={(event) =>
                  setExactFilters({ ...exactFilters, email: event.target.value })
                }
              />
            </label>

            <label>
              Age
              <input
                type="number"
                value={exactFilters.age}
                onChange={(event) =>
                  setExactFilters({ ...exactFilters, age: event.target.value })
                }
              />
            </label>
          </div>
        </div>

        <div className="filters-section">
          <h2>Recherche avancée</h2>
          <div className="filters-grid">
            <label>
              Nom contient
              <input
                type="text"
                value={advancedFilters.nameContains}
                onChange={(event) =>
                  setAdvancedFilters({ ...advancedFilters, nameContains: event.target.value })
                }
              />
            </label>

            <label>
              Email contient
              <input
                type="text"
                value={advancedFilters.emailContains}
                onChange={(event) =>
                  setAdvancedFilters({ ...advancedFilters, emailContains: event.target.value })
                }
              />
            </label>

            <label>
              Age minimum
              <input
                type="number"
                value={advancedFilters.minAge}
                onChange={(event) =>
                  setAdvancedFilters({ ...advancedFilters, minAge: event.target.value })
                }
              />
            </label>

            <label>
              Age maximum
              <input
                type="number"
                value={advancedFilters.maxAge}
                onChange={(event) =>
                  setAdvancedFilters({ ...advancedFilters, maxAge: event.target.value })
                }
              />
            </label>

            <label>
              Page
              <input
                type="number"
                value={advancedFilters.page}
                onChange={(event) =>
                  setAdvancedFilters({ ...advancedFilters, page: event.target.value })
                }
              />
            </label>

            <label>
              Taille de page
              <input
                type="number"
                value={advancedFilters.pageSize}
                onChange={(event) =>
                  setAdvancedFilters({ ...advancedFilters, pageSize: event.target.value })
                }
              />
            </label>
          </div>
        </div>

        <div className="filters-section">
          <h2>Tri</h2>
          <div className="filters-grid filters-grid-small">
            <label>
              Trier par
              <select
                value={sortField}
                onChange={(event) => setSortField(event.target.value as SortField)}
              >
                <option value="id">ID</option>
                <option value="name">Nom</option>
                <option value="email">Email</option>
                <option value="age">Age</option>
              </select>
            </label>

            <label>
              Ordre
              <select
                value={sortOrder}
                onChange={(event) => setSortOrder(event.target.value as SortOrder)}
              >
                <option value="asc">Croissant</option>
                <option value="desc">Décroissant</option>
              </select>
            </label>
          </div>
        </div>

        <div className="actions">
          <button className="load-button" onClick={loadAllUsers} disabled={loading}>
            {loading ? 'Chargement...' : 'Charger tous les utilisateurs'}
          </button>
          <button className="secondary-button" onClick={applyFilters} disabled={loading}>
            Appliquer les filtres
          </button>
          <button className="secondary-button" onClick={resetFilters} disabled={loading}>
            Réinitialiser
          </button>
        </div>

        <p className="query-info">Query utilisée : {queryUsed}</p>

        {resultSummary ? <p className="message">{resultSummary}</p> : null}

        {errorMessage ? (
          <p className="message error">
            Erreur lors de la récupération des données : {errorMessage}
          </p>
        ) : null}

        {!hasSearched && !loading ? (
          <p className="message">Aucune requête n'a encore été envoyée.</p>
        ) : null}

        {hasSearched && !loading && !errorMessage && users.length === 0 ? (
          <p className="message">Aucun utilisateur trouvé.</p>
        ) : null}

        {sortedUsers.length > 0 ? (
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Nom</th>
                  <th>Email</th>
                  <th>Age</th>
                </tr>
              </thead>
              <tbody>
                {sortedUsers.map((user) => (
                  <tr key={user.id}>
                    <td>{user.id}</td>
                    <td>{user.name}</td>
                    <td>{user.email}</td>
                    <td>{user.age}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
      </section>
    </main>
  )
}

export default App
