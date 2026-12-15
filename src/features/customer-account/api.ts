import { axiosInstance, axiosPrivate } from "~/lib/config/axios";
import { isDemoMode } from "~/demo/flag";
import type { User } from "~/features/auth/types";
import { readLocalPrefs, writeLocalPrefs } from "./local-prefs";
import type {
  AddressInput,
  AddressView,
  Option,
} from "~/features/customer-cart/types";
import type { ProfileView, SchoolView } from "./types";

// Endpoints are relative to /api/v2. Routes that exist in the backend are
// named in each comment; the rest are marked TODO(backend).

/** GET /user/shipping/address item (AddressController::addresses). */
interface RawAddress {
  id: number;
  /** Demo only: the backend has no label column. */
  label?: string | null;
  address: string;
  phone: string;
  set_default: number;
  country_id?: number;
  state_id: number;
  city_id: number;
  area_id: number | null;
  area_name?: string | null;
  city_name?: string | null;
  state_name?: string | null;
  /** False when the country/city/area was disabled or an area is now required. */
  valid?: boolean;
}

/** GET /states item. */
interface RawState {
  id: number;
  name: string;
  country_id?: number;
}

function toAddress(raw: RawAddress): AddressView {
  return {
    id: raw.id,
    // The backend has no label column; fall back to the first line of the address.
    label: raw.label || raw.address.split(",")[0],
    address: raw.address,
    phone: raw.phone,
    isDefault: raw.set_default === 1,
    stateId: raw.state_id,
    cityId: raw.city_id,
    areaId: raw.area_id,
    countryId: raw.country_id,
    // Place names give the row a title when the label repeats the street.
    area: raw.area_name ?? undefined,
    city: raw.city_name || undefined,
    state: raw.state_name ?? undefined,
  };
}

const AccountService = {
  // GET /schools (SchoolController::index): `search`, `page`, `per_page`.
  schools: async (search: string): Promise<SchoolView[]> => {
    const { data } = await axiosInstance.get<{
      data: { id: number; name: string; logo_url: string | null }[];
    }>("/schools", { params: { search, per_page: 50 } });
    return data.data.map((s) => ({
      id: s.id,
      name: s.name,
      logoUrl: s.logo_url,
    }));
  },

  // GET /states, /cities-by-state/{id}, /areas-by-city/{id}. States keep
  // their country: the address routes require `country_id`.
  states: async (): Promise<Option[]> =>
    (await axiosInstance.get<{ data: RawState[] }>("/states")).data.data.map(
      (s) => ({ id: s.id, name: s.name, countryId: s.country_id }),
    ),
  cities: async (stateId: number): Promise<Option[]> =>
    (await axiosInstance.get<{ data: Option[] }>(`/cities-by-state/${stateId}`))
      .data.data,
  areas: async (cityId: number): Promise<Option[]> =>
    (await axiosInstance.get<{ data: Option[] }>(`/areas-by-city/${cityId}`))
      .data.data,

  // Demo: GET /food/profile (TODO(backend): no such route). Real API:
  // GET /auth/user for name, email, phone and avatar; school and interests
  // come from this device (local-prefs.ts); the rider status follows the
  // account type (riders are created by an admin, there is no application).
  profile: async (): Promise<ProfileView> => {
    if (isDemoMode) {
      return (await axiosPrivate.get<ProfileView>("/food/profile")).data;
    }
    const { data: user } = await axiosPrivate.get<User>("/auth/user");
    const id = user.id ?? 0;
    const prefs = await readLocalPrefs(id);
    return {
      id,
      name: user.name ?? "",
      email: user.email,
      phone: user.phone ?? null,
      school: prefs.school,
      schoolId: prefs.schoolId,
      avatar: user.avatar_url ?? null,
      interests: prefs.interests,
      riderStatus: user.user_type === "delivery_boy" ? "approved" : "none",
    };
  },

  // Demo: POST /food/profile. Real API: POST /profile/update for the name;
  // school and interests are saved on this device (TODO(backend)).
  saveProfile: async (input: {
    school?: string;
    schoolId?: number | null;
    interests?: number[];
    name?: string;
  }): Promise<void> => {
    if (isDemoMode) {
      await axiosPrivate.post("/food/profile", input);
      return;
    }
    if (input.name !== undefined) {
      await axiosPrivate.post("/profile/update", { name: input.name });
    }
    if (input.school !== undefined || input.interests !== undefined) {
      const { data: user } = await axiosPrivate.get<User>("/auth/user");
      await writeLocalPrefs(user.id ?? 0, {
        ...(input.school !== undefined ? { school: input.school } : {}),
        ...(input.schoolId !== undefined ? { schoolId: input.schoolId } : {}),
        ...(input.interests !== undefined
          ? { interests: input.interests }
          : {}),
      });
    }
  },

  // GET /user/shipping/address (AddressController::addresses).
  addresses: async (): Promise<AddressView[]> => {
    const { data } = await axiosPrivate.get<{ data: RawAddress[] }>(
      "/user/shipping/address",
    );
    return data.data.map(toAddress);
  },

  // POST /user/shipping/create and /user/shipping/update. Both validate
  // `country_id` (required), `state_id` (in that country), `city_id` (in that
  // state) and `area_id` (required when the city has areas); 422 otherwise.
  // There is no label column, so `label` is ignored by the backend.
  saveAddress: async (
    input: AddressInput & { id?: number; countryId?: number },
  ): Promise<void> => {
    await axiosPrivate.post(
      input.id ? "/user/shipping/update" : "/user/shipping/create",
      {
        id: input.id,
        label: input.label,
        country_id: input.countryId,
        address: input.address,
        state_id: input.stateId,
        city_id: input.cityId,
        area_id: input.areaId,
        phone: input.phone,
        set_default: input.makeDefault ? 1 : 0,
      },
    );
  },

  // POST /user/shipping/make_default, GET /user/shipping/delete/{id}.
  makeDefault: async (id: number): Promise<void> => {
    await axiosPrivate.post("/user/shipping/make_default", { id });
  },
  deleteAddress: async (id: number): Promise<void> => {
    await axiosPrivate.get(`/user/shipping/delete/${id}`);
  },
};

export default AccountService;
