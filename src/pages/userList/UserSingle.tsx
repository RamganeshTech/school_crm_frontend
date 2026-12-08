import { useState, useMemo, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuthData } from '../../hooks/useAuthData';
import { Button } from '../../shared/ui/Button';
import { Input } from '../../shared/ui/Input';
import { SearchSelect } from '../../shared/ui/SearchSelect';
// import { SideModal } from '../../shared/ui/SideModal';
import { toast } from '../../shared/ui/ToastContext';

// Import your Auth/User hooks (Adjust names if they differ in your authApi)
import { useAssignRole, useGetSingleUser, useUpdateDriverBusId, useUpdateProfileImage, useUpdateUser } from '../../api_services/auth_api/authApi';
import { AUTH_CHECK_ROLES, type ValidUserRole } from '../../constants/constants';
import {
    useGetEmployeeProfileByUserId,
} from '../../api_services/auth_api/employeeProfileApi';
import { EMPLOYEE_PROFILE_TABS, UserProfileComponents } from './user_components/UserProfileComponentsGroup';
import { useGetBusDropDown } from '../../api_services/transport_api/busApi';
import { TypeBadge } from '../transport_pages/driver_substitute_pages/DriverSubstitute';
import { formatDate } from '../../utils/utils';


// type TabType = 'profile' | 'details' | 'documents';
export type EmployeeProfileTabType = 'profile' | 'professional' | 'contact' | 'bank' | 'education' | 'salary' | 'documents' | "id";



export default function UserSingle() {
    const { userId } = useParams<{ userId: string }>();
    const navigate = useNavigate();
    const { schoolId } = useAuthData();

    const [activeTab, setActiveTab] = useState<EmployeeProfileTabType>('professional');
    const [isEditingUser, setIsEditingUser] = useState(false);

    const [userFormData, setUserFormData] = useState<any>({});
    const [isImageModalOpen, setIsImageModalOpen] = useState(false);


    const fileInputRef = useRef<HTMLInputElement>(null);
    const updateImageMutation = useUpdateProfileImage();

    // const { data: users, isLoading: isUsersLoading, refetch } = useGetAllUsers({ role: 'all', schoolId: schoolId! });
    const { data: userDetails, isLoading: isUsersLoading } = useGetSingleUser(userId);

    // console.log("userDetails", userDetails)
    // const userDetails = users?.find((u: any) => u._id === userId);

    const { data: rawEmployeeProfile, isLoading: isProfileLoading, refetch } = useGetEmployeeProfileByUserId(userId);

    // 🌟 FIX 1: Safely extract the profile. Handles cases where the API returns { ok: true, data: null }
    const validProfile = rawEmployeeProfile?.data !== undefined ? rawEmployeeProfile.data : rawEmployeeProfile;
    const hasProfile = !!validProfile && Object.keys(validProfile)?.length > 0;

    const { mutateAsync: updateUser, isPending: isUserUpdating } = useUpdateUser();
    const { mutateAsync: assignRole, } = useAssignRole(); // Add this line
    const { mutateAsync: updateDriverBusId } = useUpdateDriverBusId();
    const { data: buses } = useGetBusDropDown({ schoolId: schoolId! });

    const busOptions = (buses || [])
        .filter((bus: any) => bus && bus._id)
        .map((bus: any) => ({ label: bus.registrationNo || 'Unnamed Bus', value: bus._id }));

    // Sync User Account Data
    useEffect(() => {
        if (userDetails) {
            setUserFormData({
                userName: userDetails.userName || '', email: userDetails.email || '',
                phoneNo: userDetails.phoneNo || '', role: userDetails.role || '',
                busId: userDetails.busId || ''
            });
        }
    }, [userDetails]);



    // Handlers
    const formatRole = (role: string) => role ? role.charAt(0).toUpperCase() + role.slice(1) : "N/A";
    const roleOptions = useMemo(() => AUTH_CHECK_ROLES.map(role => ({ label: formatRole((role || '')), value: role })), []);



    const handleUserEditSubmit = async () => {
        // 🌟 1. Phone Number Validation
        if (userFormData.phoneNo && !/^\d{10}$/.test(userFormData.phoneNo)) {
            toast.error("Phone number must be exactly 10 digits.");
            return; // Stop execution
        }

        try {
            // let roleUpdated = false;

            // 🌟 2. Check if the Role was changed
            if (userFormData.role !== userDetails.role) {
                await assignRole({
                    userId: userId!,
                    newRole: userFormData.role
                });
                // roleUpdated = true;
            }

            if (userFormData.role === 'driver' && userFormData.busId && userFormData.busId !== userDetails.busId) {
                await updateDriverBusId({
                    userId: userId!,
                    data: { busId: userFormData.busId }
                });
            }

            // 🌟 3. Update the Basic Info (Exclude role from this payload)
            const basicInfoPayload = {
                userName: userFormData.userName,
                email: userFormData.email,
                phoneNo: userFormData.phoneNo
            };

            await updateUser({
                userId: userId!,
                data: basicInfoPayload // Send only the basic info to the update endpoint
            });

            refetch()

            // 4. Wrap up and notify
            setIsEditingUser(false);

            // if (roleUpdated) {
            //     toast.success("Account details and system role updated successfully.");
            // } else {
            toast.success("Account profile updated successfully.");
            // }

        } catch (error: any) {
            toast.error(error.message || "Failed to update account.");
        }
    };

    const handleCancelUserEdit = () => {
        setUserFormData({
            userName: userDetails?.userName || '', email: userDetails?.email || '',
            phoneNo: userDetails?.phoneNo || '', role: userDetails?.role || '',
            busId: userDetails?.busId || ''
        });
        setIsEditingUser(false);
    };

    // 📸 Image Upload Handler
    const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        if (!file.type.startsWith('image/')) {
            toast.error("Please select a valid image file (JPG, PNG, etc.)");
            return;
        }

        if (file.size > 5 * 1024 * 1024) {
            toast.error("Image size should be less than 5MB");
            return;
        }

        try {
            // Using userId from useParams
            await updateImageMutation.mutateAsync({ userId: userId!, file });
            toast.success("Profile picture updated successfully!");
            refetch(); // Trigger refetch to grab the new image URL
        } catch (error: any) {
            toast.error(error.message || "Failed to update profile picture");
        } finally {
            if (fileInputRef.current) {
                fileInputRef.current.value = '';
            }
        }
    };


    const profileImgUrl = validProfile?.profileImage?.url || userDetails?.profileImage?.url;

    if (isUsersLoading) return <div className="p-6 text-center text-muted"><i className="fas fa-spinner fa-spin mr-2"></i> Loading user...</div>;
    if (!userDetails) return <div className="p-6 text-center text-muted">User not found.</div>;

    return (
        <div className="w-full h-full flex flex-col bg-mainBg p-4 sm:p-6">
            {/* HEADER */}


            <header className="flex items-center gap-4 mb-6 border-b border-border pb-4">
                <button
                    onClick={() => navigate(-1)}
                    className="w-8 h-8 flex items-center justify-center rounded-full bg-surface border border-border text-muted hover:text-primary transition-colors shrink-0"
                >
                    <i className="fas fa-arrow-left"></i>
                </button>



                <div className="relative shrink-0">
                    <div
                        className={`w-16 h-16 sm:w-20 sm:h-20 md:w-24 md:h-24 lg:w-28 lg:h-28 xl:w-36 xl:h-36 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center overflow-hidden shadow-sm ${profileImgUrl ? 'cursor-pointer hover:opacity-80 transition-opacity' : ''}`}
                        title={profileImgUrl ? "Click to view image" : ""}
                        onClick={() => {
                            if (profileImgUrl && !updateImageMutation.isPending) setIsImageModalOpen(true);
                        }}
                    >
                        {profileImgUrl ? (
                            <img
                                src={profileImgUrl}
                                alt={userDetails.userName}
                                className="w-full h-full object-cover"
                            />
                        ) : (
                            <span className="text-2xl sm:text-3xl md:text-4xl font-bold text-primary">
                                {userDetails.userName?.charAt(0)?.toUpperCase()}
                            </span>
                        )}

                        {/* Loading Overlay */}
                        {updateImageMutation.isPending && (
                            <div className="absolute inset-0 bg-background/50 backdrop-blur-[2px] flex items-center justify-center">
                                <i className="fas fa-circle-notch fa-spin text-primary text-xl"></i>
                            </div>
                        )}
                    </div>

                    {/* 🌟 PENCIL ICON BUTTON */}
                    <button
                        onClick={() => fileInputRef.current?.click()}
                        disabled={updateImageMutation.isPending}
                        className="absolute bottom-0 right-0 sm:bottom-1 sm:right-1 bg-surface border border-border shadow-md rounded-full w-6 h-6 sm:w-8 sm:h-8 flex items-center justify-center text-muted hover:text-primary transition-colors disabled:opacity-50 z-10"
                        title="Change Picture"
                    >
                        <i className="fas fa-pencil-alt text-[10px] sm:text-sm"></i>
                    </button>

                    {/* Hidden File Input */}
                    <input
                        type="file"
                        ref={fileInputRef}
                        className="hidden"
                        accept="image/jpeg, image/png,"
                        onChange={handleImageUpload}
                    />
                </div>
                {/* 🌟 END WRAPPER */}

                <div className="min-w-0 flex-1">
                    <h1 className="text-xl sm:text-2xl lg:text-3xl xl:text-4xl font-bold text-foreground flex items-end gap-3">
                        {userDetails.userName}
                        <span className="px-2 py-1 bg-primary-soft text-primary rounded-md text-[10px] sm:text-md  font-bold uppercase tracking-wider">
                            {formatRole(userDetails.role)}
                        </span>
                    </h1>
                    <p className="text-sm  sm:text-md lg:text-lg xl:text-xl text-muted mt-1">
                        {userDetails.email || "No email"} | {userDetails.phoneNo || "No phone"}
                    </p>
                </div>
            </header>

            <div className="border-b border-border mb-6 overflow-x-auto no-scrollbar min-h-10">
                <div className="flex items-center gap-6 w-max min-w-full px-1">
                    <button onClick={() => setActiveTab('profile')} className={`cursor-pointer pb-3 text-sm font-semibold transition-colors border-b-2 whitespace-nowrap flex-shrink-0 ${activeTab === 'profile' ? 'border-primary text-primary' : 'border-transparent text-muted hover:text-foreground'}`}>
                        <i className="far fa-id-card mr-2"></i> Account Profile
                    </button>

                    {EMPLOYEE_PROFILE_TABS.map((tab) => (
                        <button
                            key={tab.key}
                            onClick={() => setActiveTab(tab.key)}
                            className={`cursor-pointer pb-3 text-sm font-semibold transition-colors border-b-2 whitespace-nowrap flex-shrink-0 ${activeTab === tab.key ? 'border-primary text-primary' : 'border-transparent text-muted hover:text-foreground'}`}
                        >
                            <i className={`${tab.icon} mr-1.5`}></i>{tab.label}
                        </button>
                    ))}
                </div>
            </div>

            {/* TAB 1: ACCOUNT PROFILE */}
            {activeTab === 'profile' && (
                <div className="bg-surface border border-border rounded-xl p-6 shadow-sm max-w-7xl">
                    <div className="flex justify-between items-start mb-6">
                        <h2 className="text-lg font-bold text-foreground">Basic Information</h2>
                        {!isEditingUser && (
                            <Button variant="outline" size="sm" onClick={() => setIsEditingUser(true)} leftIcon="fas fa-pen">Edit Account</Button>
                        )}
                    </div>

                    {isEditingUser ? (
                        <div className="space-y-6 animate-fade-in">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <Input label="Full Name" value={userFormData.userName} onChange={(e) => setUserFormData({ ...userFormData, userName: e.target.value })} />
                                <SearchSelect label="System Role" options={roleOptions} value={userFormData.role} onChange={(opt) => setUserFormData({ ...userFormData, role: opt.value as ValidUserRole })} isClearable={false} />
                                <Input label="Email Address" type="email" value={userFormData.email} onChange={(e) => setUserFormData({ ...userFormData, email: e.target.value })} />
                                <Input label="Phone Number" type="tel" maxLength={10} value={userFormData.phoneNo} onChange={(e) => setUserFormData({ ...userFormData, phoneNo: e.target.value.replace(/\D/g, '') })} />
                                {userFormData.role === 'driver' && (
                                    <SearchSelect
                                        label="Assign Bus"
                                        options={busOptions}
                                        value={userFormData.busId}
                                        onChange={(opt: any) => setUserFormData({ ...userFormData, busId: opt?.value })}
                                        placeholder="Select a bus"
                                    />
                                )}
                            </div>
                            <div className="pt-4 border-t border-border flex justify-end gap-3">
                                <Button variant="outline" onClick={handleCancelUserEdit}>Cancel</Button>
                                <Button variant="primary" isLoading={isUserUpdating} onClick={handleUserEditSubmit}>Save Changes</Button>
                            </div>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 animate-fade-in">
                            <div><p className="text-xs font-bold text-muted uppercase tracking-wider mb-1">Full Name</p><p className="font-medium text-foreground">{userDetails.userName}</p></div>
                            <div><p className="text-xs font-bold text-muted uppercase tracking-wider mb-1">Role Configuration</p><p className="font-medium text-foreground">{formatRole(userDetails.role)}</p></div>
                            <div><p className="text-xs font-bold text-muted uppercase tracking-wider mb-1">Email Address</p><p className="font-medium text-foreground">{userDetails.email || '-'}</p></div>
                            <div><p className="text-xs font-bold text-muted uppercase tracking-wider mb-1">Phone Number</p><p className="font-medium text-foreground">{userDetails.phoneNo || '-'}</p></div>
                            {/* {userDetails.role === 'driver' && (
                                <div><p className="text-xs font-bold text-muted uppercase tracking-wider mb-1">Assigned Bus</p><p className="font-medium text-foreground">{userDetails.busId?.registrationNo || '-'}</p></div>
                            )} */}

                            {userDetails.role === 'driver' && (
                                <div>
                                    <p className="text-xs font-bold text-muted uppercase tracking-wider mb-1">Assigned Bus</p>
                                    <p className="font-medium text-foreground flex items-center gap-2">
                                        {userDetails.currentBusId?.registrationNo || '-'}
                                        {(userDetails.assignmentType === 'self_switch' || userDetails.assignmentType === 'substitute') && (
                                            <TypeBadge type={userDetails.assignmentType} />
                                        )}
                                    </p>
                                    {(userDetails.assignmentType === 'self_switch' || userDetails.assignmentType === 'substitute') && (
                                        <p className="text-xs text-muted mt-1">
                                            Default: {userDetails.busId?.registrationNo || '-'}
                                            {userDetails.todaysAssignment?.validTo &&
                                                ` · till ${formatDate(userDetails.todaysAssignment.validTo, { fallback: '-' })}`}
                                        </p>
                                    )}
                                </div>
                            )}
                        </div>
                    )}
                </div>
            )}


            <UserProfileComponents
                activeTab={activeTab}
                userId={userId!}
                schoolId={schoolId!}
                validProfile={validProfile}
                hasProfile={hasProfile}
                isLoading={isProfileLoading}
                refetch={refetch}
            />

            {isImageModalOpen && profileImgUrl && (
                <div
                    className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-fade-in"
                    onClick={() => setIsImageModalOpen(false)}
                >
                    {/* Inner container to prevent clicks on the image from closing the modal */}
                    <div
                        className="relative max-w-full max-h-full"
                        onClick={(e) => e.stopPropagation()}
                    >
                        {/* Close Button */}
                        <button
                            onClick={() => setIsImageModalOpen(false)}
                            className="absolute -top-10 right-0 md:-right-10 text-white/70 hover:text-white transition-colors text-2xl w-8 h-8 flex items-center justify-center bg-black/50 hover:bg-black/80 rounded-full"
                        >
                            <i className="fas fa-times"></i>
                        </button>

                        {/* Enlarged Image */}
                        <img
                            src={profileImgUrl}
                            alt={userDetails.userName}
                            className="max-w-full max-h-[85vh] object-contain rounded-xl shadow-2xl"
                        />
                    </div>
                </div>
            )}
        </div>
    );
}