import { useState, useEffect } from "react";
import {
  Modal,
  Form,
  Input,
  Select,
  Button,
  Space,
  Upload,
  Row,
  Col,
  InputNumber,
  Tooltip,
} from "antd";
import { UploadOutlined, QuestionCircleOutlined } from "@ant-design/icons";
import {
  achievementService,
  type CreateAchievementRequest,
  type RarityOption,
} from "../../../services/achievements";
import { categoriesService, type Category } from "../../../services/categories";
import { uploadService } from "../../../services/upload";
import { ApiError, errorHandler } from "../../../utils/api";
import { showError, showSuccess } from "../../../utils/notification";

interface AchievementCreateModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (createdName: string) => void;
}

const defaultForm: CreateAchievementRequest = {
  name: "",
  grantType: "manual",
  description: "",
  rarity: "white",
  validityDays: 0,
  category: "",
  condition: "",
  imageKey: "",
};

// 分类选项将从API动态获取

export default function AchievementCreateModal({
  isOpen,
  onClose,
  onSuccess,
}: AchievementCreateModalProps) {
  const [form] = Form.useForm();
  const [rarities, setRarities] = useState<RarityOption[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [iconFile, setIconFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (isOpen) {
      form.setFieldsValue(defaultForm);
      setIconFile(null);
      loadRarities();
      loadCategories();
    }
  }, [isOpen, form]);

  const loadRarities = async () => {
    try {
      const list = await achievementService.listRarities();
      setRarities(list);
      if (list.length > 0) {
        form.setFieldValue("rarity", list[0].code);
      }
    } catch (err) {
      console.error("Load rarities error:", err);
    }
  };

  const loadCategories = async () => {
    try {
      const data = await categoriesService.getActiveCategories();
      setCategories(data);
      if (data.length > 0) {
        form.setFieldValue("category", data[0].code);
      }
    } catch (err) {
      console.error("Failed to load categories:", err);
      showError("加载分类选项失败");
    }
  };

  if (!isOpen) return null;

  const handleSubmit = async (values: any) => {
    try {
      setSubmitting(true);
      console.log('handleSubmit called with iconFile:', iconFile);

      // 处理图标上传
      let iconUrlToUse: string | undefined = undefined;
      if (iconFile) {
        console.log('Starting image upload for file:', iconFile.name);
        try {
          setUploading(true);
          const uploadResult = await uploadService.uploadImage(iconFile);
          iconUrlToUse = uploadResult.url;
          showSuccess("图片上传成功");
        } catch (uploadErr) {
          if (uploadErr instanceof ApiError) {
            showError(`图片上传失败: ${uploadErr.message}`);
          } else {
            showError(`图片上传失败: ${(uploadErr as Error).message}`);
          }
          setSubmitting(false);
          return;
        } finally {
          setUploading(false);
        }
      }

      const payload: CreateAchievementRequest = {
        name: values.name.trim(),
        grantType: "manual",
        iconUrl: iconUrlToUse,
        imageKey: values.imageKey ? String(values.imageKey).trim() : undefined,
        description: String(values.description ?? "").trim(),
        rarity: String(values.rarity),
        validityDays: values.validityDays,
        category: String(values.category),
        condition: String(values.condition ?? "").trim(),
      } as CreateAchievementRequest;

      const created = await achievementService.create(payload);
      onSuccess(created.name);
      onClose();
    } catch (err) {
      if (err instanceof ApiError) {
        showError(errorHandler.getUserFriendlyMessage(err));
      } else {
        showError((err as Error).message);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      title="新建成就"
      open={isOpen}
      onCancel={onClose}
      footer={null}
      width={800}
      destroyOnClose
      styles={{
        body: { padding: "24px" },
      }}
    >


      <Form
        form={form}
        layout="vertical"
        onFinish={handleSubmit}
        size="large"
        initialValues={defaultForm}
      >
        <Row gutter={16}>
          <Col span={24}>
            <Form.Item
              label="成就名称"
              name="name"
              rules={[
                { required: true, message: "请输入成就名称" },
                { max: 100, message: "成就名称长度不能超过100个字符" },
              ]}
            >
              <Input placeholder="请输入成就名称" />
            </Form.Item>
          </Col>
        </Row>

        <Row gutter={16}>
          <Col span={12}>
            <Form.Item
              label="稀有度"
              name="rarity"
              rules={[{ required: true, message: "请选择稀有度" }]}
            >
              <Select
                placeholder="选择稀有度"
                options={rarities.map((opt) => ({
                  label: `${opt.name}（${opt.exp} 经验）`,
                  value: opt.code,
                }))}
              />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item
              label={
                <span>
                  有效期（天）
                  <Tooltip title="0天代表永久有效期">
                    <QuestionCircleOutlined
                      style={{ marginLeft: 4, color: "#999" }}
                    />
                  </Tooltip>
                </span>
              }
              name="validityDays"
              rules={[
                { required: true, message: "请输入有效期" },
                { type: "number", min: 0, message: "有效期必须为非负整数" },
              ]}
            >
              <InputNumber
                placeholder="0 表示永久"
                style={{ width: "100%" }}
                min={0}
              />
            </Form.Item>
          </Col>
        </Row>

        <Row gutter={16}>
          <Col span={12}>
            <Form.Item
              label="分类"
              name="category"
              rules={[{ required: true, message: "请选择分类" }]}
            >
              <Select
                placeholder="选择分类"
                options={categories.map((opt) => ({
                  value: opt.code,
                  label: opt.name,
                }))}
              />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item label="发放形式" name="grantType">
              <Input value="手动" disabled />
            </Form.Item>
          </Col>
        </Row>

        <Row gutter={16}>
          <Col span={24}>
            <Form.Item
              label="发放条件"
              name="condition"
              rules={[
                { required: true, message: "请输入发放条件" },
                { max: 200, message: "发放条件长度不能超过个字符" },
              ]}
            >
              <Input.TextArea 
                placeholder="例如：连续完成3次挑战" 
                rows={3}
                showCount
                maxLength={200}
              />
            </Form.Item>
          </Col>
        </Row>

        <Row gutter={16}>
          <Col span={24}>
            <Form.Item
              label="成就描述"
              name="description"
              rules={[
                { required: true, message: "请输入成就描述" },
                { max: 100, message: "成就描述长度不能超过100个字符" },
              ]}
            >
              <Input.TextArea 
                placeholder="请输入成就描述" 
                rows={3}
                showCount
                maxLength={100}
              />
            </Form.Item>
          </Col>
        </Row>

        <Row gutter={16}>
          <Col span={24}>
            <Form.Item
              label={
                <span>
                  图片标识
                  <Tooltip title="用于发送飞书卡片消息的图片显示">
                    <QuestionCircleOutlined style={{ marginLeft: 4, color: '#999' }} />
                  </Tooltip>
                </span>
              }
              name="imageKey"
              rules={[
                { required: true, message: "请输入图片标识" },
                { max: 100, message: "图片标识长度不能超过100个字符" },
              ]}
            >
              <Input placeholder="请输入图片标识" />
            </Form.Item>
          </Col>
        </Row>

        <Row gutter={16}>
          <Col span={24}>
            <Form.Item
              label="图标文件">
              <Upload
                listType="picture-card"
                beforeUpload={() => false}
                onChange={(info) => {
                  console.log('Upload onChange:', info);
                  if (info.file && info.file instanceof File) {
                    console.log('Setting icon file:', info.file);
                    setIconFile(info.file);
                  } else if (info.file.originFileObj) {
                    console.log('Setting icon file from originFileObj:', info.file.originFileObj);
                    setIconFile(info.file.originFileObj);
                  } else {
                    console.log('No valid file found:', info.file);
                  }
                }}
                maxCount={1}
                accept="image/*"
                disabled={uploading || submitting}
              >
                {iconFile ? null : (
                  <div>
                    <UploadOutlined />
                    <div style={{ marginTop: 8 }}>
                      {uploading ? "上传中..." : "选择图片"}
                    </div>
                  </div>
                )}
              </Upload>
              <div style={{ marginTop: 8, fontSize: 12, color: "#666" }}>
                支持 JPG、PNG、GIF 等格式，文件大小不超过 5MB
              </div>
              {iconFile && (
                <div style={{ marginTop: 4, fontSize: 12, color: "#52c41a" }}>
                  已选择文件: {iconFile.name}
                </div>
              )}
            </Form.Item>
          </Col>
        </Row>

        <Form.Item style={{ marginBottom: 0, marginTop: 32 }}>
          <Space style={{ width: "100%", justifyContent: "flex-end" }}>
            <Button onClick={onClose} size="large">
              取消
            </Button>
            <Button
              type="primary"
              htmlType="submit"
              loading={submitting}
              size="large"
            >
              创建成就
            </Button>
          </Space>
        </Form.Item>
      </Form>
    </Modal>
  );
}
